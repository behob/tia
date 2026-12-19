import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { identity, protect } from '../../lib/shop/access';
import { ShopError } from '../../lib/shop/store';
import { articles, photo, addPhoto, saveArticle } from '../../lib/blog/store';
export const prerender = false;
export const ALL: APIRoute = async ({ request, url }) => {
  const headers = new Headers();
  protect(headers);
  const reply = (body: unknown, status = 200) => Response.json(body, { headers, status });
  if (!(await identity(request, env))) return reply({ error: 'Sign in through Cloudflare Access.' }, 403);
  try {
    if (request.method === 'GET') {
      const file = url.searchParams.get('image');
      if (file) return await photo(env, request, file, true);
      return reply(await articles(env.SHOP_DB, true));
    }
    if (request.method !== 'POST') return reply({ error: 'Unsupported method.' }, 405);
    if (request.headers.get('origin') !== url.origin || request.headers.get('x-blog-admin') !== '1')
      return reply({ error: 'Invalid origin.' }, 403);
    const type = request.headers.get('content-type');
    if (type !== 'image/webp' && type !== 'application/json') return reply({ error: 'Unsupported content.' }, 415);
    const limit = type === 'image/webp' ? 1000000 : 100000;
    if (!request.headers.has('content-length') || Number(request.headers.get('content-length')) > limit)
      return reply({ error: 'File or article too large.' }, 413);
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > limit) return reply({ error: 'File or article too large.' }, 413);
    if (type === 'image/webp') return reply({ src: await addPhoto(env.SHOP_DB, env.SHOP_MEDIA, bytes) }, 201);
    return await saveArticle(env.SHOP_DB, JSON.parse(new TextDecoder().decode(bytes)), headers);
  } catch (e) {
    if (e instanceof ShopError || e instanceof SyntaxError) return reply({ error: 'Invalid image or article.' }, 400);
    return reply({ error: 'Blog storage unavailable. Check the D1 migration and R2 binding.' }, 503);
  }
};
