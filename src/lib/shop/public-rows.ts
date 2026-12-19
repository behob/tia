import { toProduct } from './rows';
import type { Product } from './catalogue';

// Cheap revalidation pre-check: current revision, but only when the given
// product (if any) is published. Returns null for drafts/missing items so
// callers fall through to a 404 and never answer 304 for them.
export async function publicRevision(db: D1Database, publishedId?: string): Promise<number | null> {
  const row = await db
    .prepare(
      `SELECT revision FROM shop_state WHERE id=1
       AND (?1 IS NULL OR EXISTS(SELECT 1 FROM shop_products WHERE id=?1 AND status='published'))`,
    )
    .bind(publishedId ?? null)
    .first<{ revision: number }>();
  return row ? Number(row.revision) : null;
}

export async function publishedProduct(db: D1Database, id: string) {
  const [state, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db.prepare("SELECT category,details FROM shop_products WHERE status='published' AND id=?").bind(id),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  const row = items.results[0] as { category: string; details: string } | undefined;
  return row ? { product: toProduct(row), revision: Number(state.results[0].revision) } : null;
}

export async function publicCatalogue(db: D1Database, id: string | null, cards: boolean) {
  const revision = db.prepare('SELECT revision FROM shop_state WHERE id=1');
  if (id) {
    const [state, items] = await db.batch<Record<string, unknown>>([
      revision,
      db
        .prepare(
          `SELECT category,details FROM shop_products WHERE status='published'
      AND EXISTS(SELECT 1 FROM shop_products WHERE id=?1 AND status='published')
      ORDER BY id=?1 DESC,category=(SELECT category FROM shop_products WHERE id=?1) DESC,position LIMIT 5`,
        )
        .bind(id),
    ]);
    if (!items.results.length) return null;
    return {
      revision: Number(state.results[0].revision),
      products: (items.results as { category: string; details: string }[]).map(toProduct),
    };
  }
  // Keep the compact search index for instant local filtering, including enquiries and bookmarked filters.
  const columns = cards
    ? `id,name,category,design_group,price,json_extract(details,'$.alt') AS alt,
    json_extract(details,'$.estimate') AS estimate,json_extract(details,'$.images[0]') AS cover`
    : 'category,details';
  const [state, items] = await db.batch<Record<string, unknown>>([
    revision,
    db.prepare('SELECT ' + columns + " FROM shop_products WHERE status='published' ORDER BY position"),
  ]);
  return {
    revision: Number(state.results[0].revision),
    products: cards
      ? items.results.map(({ id, name, category, design_group, price, alt, estimate, cover }) => ({
          id,
          name,
          category,
          group: design_group ?? undefined,
          price,
          alt,
          estimate: estimate == null ? undefined : Boolean(estimate),
          images: [cover],
        }))
      : (items.results as { category: string; details: string }[]).map(toProduct),
  };
}

export async function directory(db: D1Database) {
  const [state, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db.prepare(
      `SELECT p.id,p.name,p.category,p.price,json_extract(p.details,'$.estimate') AS estimate
   FROM shop_products p JOIN shop_categories c ON c.name=p.category
   WHERE p.status='published' ORDER BY c.position,p.position`,
    ),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  const results = items.results as (Pick<Product, 'id' | 'name' | 'category' | 'price'> & {
    estimate: number | null;
  })[];
  const visible = results.map((r) => ({ ...r, estimate: Boolean(r.estimate) }));
  return {
    visible,
    categories: [...new Set(visible.map((r) => r.category))],
    revision: Number(state.results[0].revision),
  };
}

export async function shopSitemap(db: D1Database) {
  const [state, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db.prepare("SELECT id FROM shop_products WHERE status='published' ORDER BY position"),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  return {
    revision: Number(state.results[0].revision),
    ids: (items.results as { id: string }[]).map((row) => row.id),
  };
}
