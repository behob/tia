import { identity, protect } from '../../lib/shop/access';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
export const prerender = false;
export const GET: APIRoute = async ({ url, request }) => {
  const privateRoute = url.pathname.startsWith('/admin/');
  const headers = new Headers();
  protect(headers);
  if (privateRoute && !(await identity(request, env))) return new Response(null, { status: 403, headers });
  const kind = url.searchParams.has('asset') ? 'asset' : url.searchParams.has('gallery') ? 'gallery' : 'id';
  const id = url.searchParams.get(kind);
  const sql =
    kind === 'gallery' && url.searchParams.has('thumb')
      ? 'SELECT thumbnail AS photo FROM studio_gallery WHERE published=1 AND id=?'
      : 'SELECT photo FROM studio_files WHERE id=?';
  const query = privateRoute
    ? sql
    : sql + " AND EXISTS (SELECT 1 FROM studio_usage WHERE id=? AND kind=? AND state='published')";
  const bytes =
    id && /^[a-f0-9-]{36}$/.test(id)
      ? await env.SHOP_DB.prepare(query)
          .bind(...(privateRoute ? [id] : [id, id, kind]))
          .first<number[] | ArrayBuffer>('photo')
      : null;
  if (!bytes) return new Response(null, { status: 404, headers });
  headers.set('Content-Type', 'image/webp');
  if (!privateRoute) headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  return new Response(Array.isArray(bytes) ? Uint8Array.from(bytes) : bytes, { headers });
};
