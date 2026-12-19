import { allLandings } from '../../lib/shop/landings';
import { adminPage } from '../../lib/shop/admin-page';

import { flushDeletes } from '../../lib/shop/rows';
import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { identity, protect } from '../../lib/shop/access';
import { catalogue, ensureReady, imageResponse, save, saveThumbnail, ShopError, upload } from '../../lib/shop/store';

export const prerender = false;
export const ALL: APIRoute = async ({ request }) => {
  const headers = new Headers();
  protect(headers);
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });
  if (!(await identity(request, env))) return reply({ error: 'Sign in again to manage the shop.' }, 403);
  try {
    const params = new URL(request.url).searchParams;
    const id = params.get('image');
    if (request.method === 'GET' && id && /^[a-f0-9-]{36}$/.test(id))
      return await imageResponse(env.SHOP_DB, env.SHOP_MEDIA, id, headers, true, params.has('thumb'));
    if (request.method === 'GET') {
      await flushDeletes(env.SHOP_DB, env.SHOP_MEDIA).catch(() => console.error('Shop media cleanup pending'));
      const params = new URL(request.url).searchParams;
      if (params.has('landings')) return reply(await allLandings(env.SHOP_DB));
      if (params.has('view')) {
        await ensureReady(env.SHOP_DB);
        return reply(await adminPage(env.SHOP_DB, params));
      }
      return reply(await catalogue(env.SHOP_DB, true));
    }
    if (request.method !== 'POST') return reply({ error: 'Unsupported method.' }, 405);
    if (request.headers.get('origin') !== new URL(request.url).origin || request.headers.get('x-shop-admin') !== '1')
      return reply({ error: 'Invalid origin.' }, 403);
    const type = request.headers.get('content-type');
    if (type !== 'application/json' && type !== 'image/webp') return reply({ error: 'Unsupported content.' }, 415);
    // A thumbnail upload references its full upload by id; the stored key is
    // always derived server-side, never supplied by the client.
    const thumbFor = request.headers.get('x-shop-thumb');
    if (thumbFor !== null && (type !== 'image/webp' || !/^[a-f0-9-]{36}$/.test(thumbFor)))
      return reply({ error: 'Invalid thumbnail reference.' }, 400);
    const limit = type === 'image/webp' ? (thumbFor ? 256000 : 1000000) : 20000;
    if (!request.headers.has('content-length') || Number(request.headers.get('content-length')) > limit)
      throw new ShopError('File too large.', 413);
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > limit) throw new ShopError('File too large.', 413);
    if (new URL(request.url).searchParams.has('lead')) {
      if (type !== 'application/json') return reply({ error: 'JSON required.' }, 415);
      const { reference, revision, status, date } = JSON.parse(new TextDecoder().decode(bytes)) ?? {};
      if (
        typeof reference !== 'string' ||
        !/^[a-f0-9-]{36}$/.test(reference) ||
        !Number.isSafeInteger(revision) ||
        !['new', 'contacted', 'confirmed', 'won', 'closed'].includes(status) ||
        typeof date !== 'string' ||
        (date !== '' &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !Number.isFinite(Date.parse(date)) ||
            new Date(date).toISOString().slice(0, 10) !== date))
      )
        return reply({ error: 'Invalid update.' }, 400);
      const updated = await env.SHOP_DB.prepare(
        'UPDATE enquiries SET status=?,follow_up=?,revision=revision+1 WHERE reference=? AND revision=?',
      )
        .bind(status, date || null, reference, revision)
        .run();
      return updated.meta.changes ? reply({ ok: true }) : reply({ error: 'Reload the enquiry.' }, 409);
    }
    if (type === 'image/webp')
      return reply(
        {
          src: thumbFor
            ? await saveThumbnail(env.SHOP_DB, env.SHOP_MEDIA, thumbFor, bytes)
            : await upload(env.SHOP_DB, env.SHOP_MEDIA, bytes),
        },
        201,
      );
    return reply(
      await save(
        env.SHOP_DB,
        env.SHOP_MEDIA,
        JSON.parse(new TextDecoder().decode(bytes)),
        new URL(request.url).searchParams.has('compact'),
      ),
    );
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ error: 'Invalid data.' }, 400);
    if (error instanceof ShopError) return reply({ error: error.message }, error.status);
    return reply({ error: 'Catalogue unavailable. Check the shop database and migrations.' }, 503);
  }
};
