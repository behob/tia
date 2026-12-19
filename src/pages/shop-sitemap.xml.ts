import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { ensureReady } from '../lib/shop/store';
import { productUrl } from '../lib/shop/catalogue';

export const prerender = false;
export const GET: APIRoute = async ({ site }) => {
  await ensureReady(env.SHOP_DB);
  const { results: products } = await env.SHOP_DB.prepare(
    "SELECT id FROM shop_products WHERE status='published' ORDER BY position",
  ).all<{ id: string }>();
  const links = products
    .filter((p) => /^[a-z][a-z0-9-]*$/.test(p.id))
    .map((p) => '<url><loc>' + new URL(productUrl(p.id), site).href + '</loc></url>');
  links.unshift('<url><loc>' + new URL('/shop/directory/', site).href + '</loc></url>');
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      links.join('') +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
};
