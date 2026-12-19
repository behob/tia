import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { publicCatalogue } from '../../../lib/shop/public-rows';
import { ensureReady, imageResponse } from '../../../lib/shop/store';
export const prerender = false;
export const GET: APIRoute = async ({ params, url }) => {
  const file = params.file ?? '';
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=86400',
  });
  const missing = () => new Response(null, { status: 404, headers });
  try {
    if (file !== 'catalogue' && !/^[a-f0-9-]{36}\.webp$/.test(file)) return missing();
    if (file !== 'catalogue') return await imageResponse(env.SHOP_DB, env.SHOP_MEDIA, file.slice(0, -5), headers);
    await ensureReady(env.SHOP_DB);
    const result = await publicCatalogue(env.SHOP_DB, url.searchParams.get('item'), url.searchParams.has('cards'));
    return result ? Response.json(result, { headers }) : missing();
  } catch {
    return new Response(null, { status: 503, headers });
  }
};
