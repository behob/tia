import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
export const prerender = false;
export const GET: APIRoute = async ({ url }) => {
  const id = url.searchParams.get('id');
  const bytes =
    id && /^[0-9a-f-]{36}$/.test(id)
      ? await env.SHOP_DB.prepare('SELECT photo FROM studio_images WHERE id=?').bind(id).first<ArrayBuffer>('photo')
      : null;
  if (!bytes) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
