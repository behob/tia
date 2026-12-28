import { shopTrace } from '../lib/shop/availability';
import { landings, pathFor } from '../lib/shop/landings';
import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { ensureReady } from '../lib/shop/store';
import { shopSitemap, publicRevision } from '../lib/shop/public-rows';
import { productUrl } from '../lib/shop/catalogue';
import { MIN_INDEXABLE_DESIGNS } from '../lib/shop/taxonomy';
import { PUBLIC_CACHE, shopEtag, notModified } from '../lib/shop/http-cache';

export const prerender = false;
export const GET: APIRoute = async ({ site, request }) => {
  const trace = shopTrace('sitemap');
  try {
    trace.begin('initialize');
    await ensureReady(env.SHOP_DB);
    if (request.headers.has('if-none-match')) {
      trace.begin('revision');
      const revision = await publicRevision(env.SHOP_DB);
      if (revision !== null) {
        const cached = notModified(request, shopEtag('sitemap', revision));
        if (cached) return cached;
      }
    }
    trace.begin('items');
    const { revision, ids, taxonomy } = await shopSitemap(env.SHOP_DB);
    // Every published product belongs here, including the original numeric
    // items and slugs that start with a digit (e.g. 3d-wall-panel-…).
    const links = ids.map((id) => '<url><loc>' + new URL(productUrl(id), site).href + '</loc></url>');
    // Category and subcategory landing pages, excluding thin ones below
    // the indexability threshold (they serve noindex,follow instead).
    const categoryTotals = new Map<string, number>();
    for (const row of taxonomy) categoryTotals.set(row.category, (categoryTotals.get(row.category) ?? 0) + row.total);
    trace.begin('landings');
    const saved = await landings(env.SHOP_DB);
    const landing = [
      ...[...categoryTotals]
        .filter(([, total]) => total >= MIN_INDEXABLE_DESIGNS)
        .map(([category]) => pathFor(saved, category)),
      ...taxonomy
        .filter(
          (row) =>
            row.group &&
            row.total >= MIN_INDEXABLE_DESIGNS &&
            // Skip a lone subcategory covering its whole category: it
            // duplicates the category page and serves noindex.
            !(
              taxonomy.filter((other) => other.category === row.category && other.group).length === 1 &&
              row.total === categoryTotals.get(row.category)
            ),
        )
        .map((row) => pathFor(saved, row.category, row.group)),
    ];
    for (const path of landing.reverse()) links.unshift('<url><loc>' + new URL(path, site).href + '</loc></url>');
    links.unshift('<url><loc>' + new URL('/shop/directory/', site).href + '</loc></url>');
    links.unshift('<url><loc>' + new URL('/shop/', site).href + '</loc></url>');
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        links.join('') +
        '</urlset>',
      {
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': PUBLIC_CACHE,
          ETag: shopEtag('sitemap', revision),
        },
      },
    );
  } catch (error) {
    trace.failed(error);
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};
export const HEAD = GET;
