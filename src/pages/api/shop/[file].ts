import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { catalogue, mediaPath, imageResponse } from '../../../lib/shop/store';
export const prerender = false;
export const GET: APIRoute = async ({ params }) => {
  const file = params.file ?? '';
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=86400',
  });
  const missing = () => new Response(null, { status: 404, headers });
  try {
    if (file !== 'catalogue' && !/^[a-f0-9-]{36}\.webp$/.test(file)) return missing();
    const { products, revision } = await catalogue(env.SHOP_DB);
    const published = products.filter((p) => p.status === 'published');
    if (file === 'catalogue') return Response.json({ revision, products: published }, { headers });
    const id = file.slice(0, -5);
    if (!published.some((p) => p.images.includes(mediaPath(id)))) return missing();
    headers.set('Cache-Control', 'public, max-age=3600');
    return await imageResponse(env.SHOP_DB, id, headers);
  } catch {
    return new Response(null, { status: 503, headers });
  }
};
