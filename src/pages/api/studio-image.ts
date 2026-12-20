import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
export const prerender = false;
export const GET: APIRoute = async ({ url }) => {
  const gallery = url.searchParams.get('gallery');
  const id = gallery || url.searchParams.get('id');
  const sql = gallery
    ? url.searchParams.has('thumb')
      ? 'SELECT thumbnail AS photo FROM studio_gallery WHERE id=? AND published=1'
      : 'SELECT photo FROM studio_gallery WHERE id=? AND published=1'
    : 'SELECT photo FROM studio_images WHERE id=?';
  const bytes =
    id && /^[0-9a-f-]{36}$/.test(id)
      ? await env.SHOP_DB.prepare(sql).bind(id).first<number[] | ArrayBuffer>('photo')
      : null;
  if (!bytes) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(Array.isArray(bytes) ? Uint8Array.from(bytes) : bytes, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
