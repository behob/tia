import { removeUnused } from '../../lib/studio/library';
import { createEntry } from '../../lib/studio/entries';
import { uploadGallery } from '../../lib/studio/gallery';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { identity, protect } from '../../lib/shop/access';
import { ShopError } from '../../lib/shop/store';
import { publish } from '../../lib/studio/save';
export const prerender = false;
export const POST: APIRoute = async ({ request, url }) => {
  const headers = new Headers();
  protect(headers);
  const reply = (error: string, status: number) => Response.json({ error }, { status, headers });
  if (
    !(await identity(request, env)) ||
    request.headers.get('origin') !== url.origin ||
    request.headers.get('x-studio-admin') !== '1'
  )
    return reply('Sign in to publish.', 403);
  const size = Number(request.headers.get('content-length'));
  if (!size || size > 3500000) return reply('The upload is too large.', 413);
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data;'))
    return reply('Use the page editor.', 415);
  try {
    const data = await request.formData().catch(() => null);
    if (!data) return reply('Invalid form.', 400);
    if (data.get('action') === 'removeUnused')
      return Response.json(await removeUnused(env.SHOP_DB, String(data.get('id'))), { headers });
    if (data.get('action') === 'create') return Response.json(await createEntry(env.SHOP_DB, data), { headers });
    if (data.get('action') === 'upload') return Response.json(await uploadGallery(env.SHOP_DB, data), { headers });
    return Response.json(await publish(env.SHOP_DB, data), { headers });
  } catch (e) {
    return e instanceof ShopError
      ? reply(e.message, e.status)
      : reply('Could not publish. Check the database migration.', 503);
  }
};
