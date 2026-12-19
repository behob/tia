import { env, waitUntil } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { imageSizes } from '../../lib/shop/designs';

export const prerender = false;

// This namespace is public artwork only. Uploaded drafts never use these keys.
export const GET: APIRoute = async ({ params, request }) => {
  const file = params.image ?? '';
  if (!/^[a-f0-9]{14}(-sm)?\.webp$/.test(file) || !imageSizes.has('/designs/' + file.replace('-sm.webp', '.webp')))
    return new Response(null, { status: 404 });
  const key = new Request(new URL('/designs/' + file, request.url));
  const validator = request.headers.get('if-none-match');
  if (validator) key.headers.set('If-None-Match', validator);
  const cache = await caches.open('shop-designs');
  const hit = await cache.match(key);
  if (hit) return hit;
  const object = await env.SHOP_MEDIA.get('designs/' + file);
  if (!object) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const response = new Response(object.body, {
    headers: {
      'Content-Type': 'image/webp',
      'Content-Length': String(object.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Strict-Transport-Security': 'max-age=86400',
      ETag: object.httpEtag,
      'X-Shop-Storage': 'r2',
    },
  });
  waitUntil(cache.put(key, response.clone()).catch(() => undefined));
  if (validator === object.httpEtag)
    return new Response(null, { status: 304, headers: { ETag: object.httpEtag } });
  return response;
};

