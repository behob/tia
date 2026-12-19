import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { ensureReady } from '../lib/shop/store';
import { shopSitemap, publicRevision } from '../lib/shop/public-rows';
import { productUrl } from '../lib/shop/catalogue';
import { PUBLIC_CACHE, shopEtag, notModified } from '../lib/shop/http-cache';

export const prerender = false;
export const GET: APIRoute = async ({ site, request }) => {
  try {
    await ensureReady(env.SHOP_DB);
    if (request.headers.has('if-none-match')) {
      const revision = await publicRevision(env.SHOP_DB);
      if (revision !== null) {
        const cached = notModified(request, shopEtag('sitemap', revision));
        if (cached) return cached;
      }
    }
    const { revision, ids } = await shopSitemap(env.SHOP_DB);
    // Every published product belongs here, including the original numeric
    // items and slugs that start with a digit (e.g. 3d-wall-panel-…).
    const links = ids.map((id) => '<url><loc>' + new URL(productUrl(id), site).href + '</loc></url>');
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
  } catch {
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};
export const HEAD = GET;
