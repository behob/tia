import { shopTrace } from '../../../lib/shop/availability';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { publicCatalogue, publicRevision, quoteCards, recentCards, historyCards } from '../../../lib/shop/public-rows';
import { parseSelection } from '../../../lib/shop/selection';
import { ensureReady, imageResponse } from '../../../lib/shop/store';
import { PUBLIC_CACHE, shopEtag, notModified } from '../../../lib/shop/http-cache';
export const prerender = false;
export const GET: APIRoute = async ({ params, url, request }) => {
  const file = params.file ?? '';
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=86400',
  });
  const missing = () => new Response(null, { status: 404, headers });
  const trace = shopTrace('catalogue');
  try {
    const imageMatch = /^([a-f0-9-]{36})(-sm)?\.webp$/.exec(file);
    if (file !== 'catalogue' && !imageMatch) return missing();
    // Uploaded images stay private and uncacheable; only the public
    // catalogue JSON revalidates.
    trace.begin('media');
    if (file !== 'catalogue')
      return await imageResponse(env.SHOP_DB, env.SHOP_MEDIA, imageMatch![1], headers, false, !!imageMatch![2]);
    const recent = url.searchParams.has('recent');
    const history = url.searchParams.has('history');
    const selection =
      recent || history
        ? parseSelection(
            new URLSearchParams({ designs: url.searchParams.get(recent ? 'recent' : 'history')! }),
            'designs',
          )
        : url.searchParams.has('designs')
          ? parseSelection(url.searchParams, 'designs')
          : null;
    if (selection && (selection.issue || (recent && selection.ids.length > 11) || url.searchParams.size !== 1))
      return new Response(null, { status: 400, headers });
    trace.begin('initialize');
    await ensureReady(env.SHOP_DB);
    if (selection) {
      trace.begin('items');
      if (history) return Response.json(await historyCards(env.SHOP_DB, selection.ids), { headers });
      return Response.json(
        recent ? await recentCards(env.SHOP_DB, selection.ids) : await quoteCards(env.SHOP_DB, selection.ids),
        { headers },
      );
    }
    const item = url.searchParams.get('item');
    const cards = url.searchParams.has('cards');
    const variant = item ? 'item-' + encodeURIComponent(item) : cards ? 'cards' : 'catalogue';
    if (request.headers.has('if-none-match')) {
      trace.begin('revision');
      const revision = await publicRevision(env.SHOP_DB, item || undefined);
      if (revision !== null) {
        const cached = notModified(request, shopEtag(variant, revision), headers);
        if (cached) return cached;
      }
    }
    trace.begin('items');
    const result = await publicCatalogue(env.SHOP_DB, item, cards);
    if (!result) return missing();
    headers.set('Cache-Control', PUBLIC_CACHE);
    headers.set('ETag', shopEtag(variant, result.revision));
    return Response.json(result, { headers });
  } catch (error) {
    headers.set('Cache-Control', 'no-store');
    trace.failed(error);
    return new Response(null, { status: 503, headers });
  }
};
export const HEAD = GET;
