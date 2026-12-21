// Natural-language design search backed by Cloudflare AI Search.
//
// The shop's tokenised search stays the default. Queries that read like a
// sentence ("warm minimalist majlis with walnut panels") are sent to the
// AI Search instance that indexes one document per published design, and
// the ranked design IDs are merged ahead of the tokenised matches.
//
// AI Search includes 1,000 semantic queries per month and bills beyond
// that, so responses are cached at the edge for a day and a monthly KV
// counter caps uncached queries. On cap, error or a missing binding the
// endpoint answers 429/503 and the storefront silently keeps the
// tokenised results.

export interface DesignSearchHit {
  id: string;
  score: number;
}

interface SearchChunk {
  score: number;
  item: { key: string };
}

export interface DesignSearchEnv {
  DESIGN_SEARCH?: Pick<AiSearchInstance, 'search'>;
  SESSION?: {
    get: (key: string) => Promise<string | null>;
    put: (key: string, value: string, options?: { expirationTtl?: number }) => Promise<void>;
  };
  AI_SEARCH_MONTHLY_CAP?: string;
}

const MAX_BODY = 1024;
const DEFAULT_MONTHLY_CAP = 900;
const CACHE_TTL_SECONDS = 86_400;

export const normaliseQuery = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

/** Sentence-like queries go to AI Search; short keyword searches stay local. */
export const isNaturalLanguageQuery = (value: string) => {
  const query = normaliseQuery(value);
  return query.length >= 16 && query.split(' ').length >= 4;
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

interface SearchInput {
  q: string;
  category?: string;
  min?: number;
  max?: number;
}

function parseInput(body: unknown): SearchInput | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { q, category, min, max, ...extra } = body as Record<string, unknown>;
  if (Object.keys(extra).length > 0) return null;
  if (typeof q !== 'string' || q.trim().length < 12 || q.trim().length > 160) return null;
  if (!isNaturalLanguageQuery(q)) return null;
  if (category !== undefined && (typeof category !== 'string' || !category || category.length > 60)) return null;
  for (const bound of [min, max]) {
    if (
      bound !== undefined &&
      (typeof bound !== 'number' || !Number.isFinite(bound) || bound < 0 || bound > 10_000_000)
    )
      return null;
  }
  if (typeof min === 'number' && typeof max === 'number' && min > max) return null;
  return {
    q: q.trim(),
    ...(typeof category === 'string' ? { category } : {}),
    ...(typeof min === 'number' ? { min } : {}),
    ...(typeof max === 'number' ? { max } : {}),
  };
}

function filtersFor(input: SearchInput) {
  const filters: VectorizeVectorMetadataFilter = {};
  if (input.category) filters.category = input.category;
  const price: Record<string, number> = {};
  if (input.min !== undefined) price.$gte = input.min;
  if (input.max !== undefined) price.$lte = input.max;
  if (Object.keys(price).length) filters.price = price;
  return Object.keys(filters).length ? filters : undefined;
}

export function hitsFromChunks(chunks: SearchChunk[]): DesignSearchHit[] {
  const seen = new Set<string>();
  const hits: DesignSearchHit[] = [];
  for (const chunk of chunks) {
    const id = chunk.item.key.replace(/\.md$/, '');
    if (!/^design-[a-z0-9-]+$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    hits.push({ id, score: Math.round(chunk.score * 1000) / 1000 });
  }
  return hits;
}

const cacheKeyFor = (input: SearchInput) =>
  new Request(
    'https://tiadecors.com/api/design-search?k=' +
      encodeURIComponent([normaliseQuery(input.q), input.category || '', input.min ?? '', input.max ?? ''].join('|')),
  );

export async function handleDesignSearch(
  request: Request,
  env: DesignSearchEnv,
  cache: Cache | undefined = typeof caches !== 'undefined'
    ? (caches as CacheStorage & { default: Cache }).default
    : undefined,
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method' });
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const sameOrigin = origin
    ? origin === url.origin
    : !!referer && URL.canParse(referer) && new URL(referer).origin === url.origin;
  if (!sameOrigin) return json(403, { error: 'origin' });
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return json(415, { error: 'content-type' });
  if (Number(request.headers.get('content-length')) > MAX_BODY) return json(413, { error: 'too-large' });
  let input: SearchInput | null;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { error: 'too-large' });
    input = parseInput(JSON.parse(text));
  } catch {
    return json(400, { error: 'invalid' });
  }
  if (!input) return json(400, { error: 'invalid' });
  if (!env.DESIGN_SEARCH) return json(503, { error: 'unavailable' });

  const cacheKey = cacheKeyFor(input);
  if (cache) {
    const cached = await cache.match(cacheKey).catch(() => undefined);
    if (cached) return cached;
  }

  // Monthly cap on uncached queries, counted approximately in KV. The
  // included AI Search allowance is 1,000 semantic queries per month;
  // the default cap leaves headroom for dashboard playground use.
  const cap = Number.parseInt(env.AI_SEARCH_MONTHLY_CAP || '', 10) || DEFAULT_MONTHLY_CAP;
  const month = new Date().toISOString().slice(0, 7);
  const counterKey = `ai-search-queries:${month}`;
  let used = 0;
  if (env.SESSION) {
    used = Number.parseInt((await env.SESSION.get(counterKey).catch(() => null)) || '0', 10) || 0;
    if (used >= cap) return json(429, { error: 'cap' });
  }

  let hits: DesignSearchHit[];
  try {
    const result = await env.DESIGN_SEARCH.search({
      query: input.q,
      ai_search_options: {
        retrieval: { max_num_results: 24, match_threshold: 0.45, filters: filtersFor(input) },
      },
    });
    hits = hitsFromChunks(result.chunks || []);
  } catch {
    return json(503, { error: 'unavailable' });
  }

  if (env.SESSION) {
    await env.SESSION.put(counterKey, String(used + 1), { expirationTtl: 40 * 86_400 }).catch(() => undefined);
  }
  const response = json(200, { hits });
  if (cache) {
    const stored = new Response(response.clone().body, response);
    stored.headers.set('Cache-Control', `public, s-maxage=${CACHE_TTL_SECONDS}`);
    await cache.put(cacheKey, stored).catch(() => undefined);
  }
  return response;
}
