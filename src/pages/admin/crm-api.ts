import { exportCustomer, parseExportRequest } from '../../lib/shop/salesDesk';
import { saveEstimate } from '../../lib/shop/quotation';
import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { identity, protect } from '../../lib/shop/access';
import { saveCard } from '../../lib/shop/crm';
export const prerender = false;
export const ALL: APIRoute = async ({ request }) => {
  const headers = new Headers();
  protect(headers);
  const reply = (status: number) => new Response(null, { headers, status });
  if (!(await identity(request, env))) return reply(403);
  const url = new URL(request.url);
  try {
    if (request.method === 'GET') {
      const id = url.searchParams.get('photo');
      if (!id || !/^[a-f0-9-]{36}$/.test(id)) return reply(404);
      const bytes = await env.SHOP_DB.prepare('SELECT photo FROM crm_photos WHERE id=?')
        .bind(id)
        .first<number[] | ArrayBuffer>('photo');
      if (!bytes) return reply(404);
      headers.set('Content-Type', 'image/webp');
      return new Response(Array.isArray(bytes) ? Uint8Array.from(bytes) : bytes, { headers });
    }
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('origin') !== url.origin || request.headers.get('x-shop-admin') !== '1') return reply(403);
    if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) return reply(415);
    const length = Number(request.headers.get('content-length'));
    if (!length || length > 1250000) return reply(413);
    const data = await request.formData().catch(() => null);
    if (data?.get('action') === 'export') {
      if (!parseExportRequest(data)) return reply(400);
      const record = await exportCustomer(env.SHOP_DB, data);
      if (!record) return reply(409);
      headers.set('Content-Disposition', 'attachment; filename="studio-customer.json"');
      return Response.json(record, { headers });
    }
    if (data?.get('action') === 'estimate') return reply(await saveEstimate(env.SHOP_DB, data));
    return reply(data ? await saveCard(env.SHOP_DB, data) : 400);
  } catch {
    return reply(503);
  }
};
