import { identity, protect } from '../../lib/shop/access';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
export const prerender = false;
export const GET: APIRoute = async ({ url, request }) => {
  const gallery = url.searchParams.get('gallery');
  const id = gallery || url.searchParams.get('id');
  const sql = gallery
    ? url.searchParams.has('thumb')
      ? 'SELECT thumbnail AS photo FROM studio_gallery WHERE id=? AND published=1'
      : 'SELECT photo FROM studio_gallery WHERE id=? AND published=1'
    : 'SELECT photo FROM studio_images WHERE id=?';
  const isPublic = await env.SHOP_DB.prepare(
    "SELECT 1 FROM studio_pages WHERE state='published' AND path=(SELECT path FROM " +
      (gallery ? 'studio_gallery' : 'studio_images') +
      ' WHERE id=?)',
  )
    .bind(id || '')
    .first();
  if (!isPublic && (!url.pathname.startsWith('/admin/') || !(await identity(request, env))))
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const bytes =
    id && /^[0-9a-f-]{36}$/.test(id)
      ? await env.SHOP_DB.prepare(sql).bind(id).first<number[] | ArrayBuffer>('photo')
      : null;
  if (!bytes) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const privateHeaders = new Headers();
  protect(privateHeaders);
  privateHeaders.set('Content-Type', 'image/webp');
  return new Response(Array.isArray(bytes) ? Uint8Array.from(bytes) : bytes, {
    headers: !isPublic
      ? privateHeaders
      : {
          'Content-Type': 'image/webp',
          'Cache-Control': 'public, max-age=0, must-revalidate',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'",
        },
  });
};
