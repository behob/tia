import { z } from 'astro/zod';
import { blogSchema } from './schema';
import originals from './originals.json';
import { webpDimensions } from '../shop/store';

export type Article = z.output<typeof blogSchema>;
type Row = { slug: string; revision: number; content: string };
export const today = () => new Date().toISOString().slice(0, 10);
export const visible = "status='published' AND published_on<=?";
export async function articles(db: D1Database, admin = false) {
  const sql =
    'SELECT slug,revision,content FROM blog_posts' +
    (admin ? '' : ' WHERE ' + visible) +
    ' ORDER BY published_on DESC,slug';
  const query = db.prepare(sql);
  const { results } = await (admin ? query : query.bind(today())).all<Row>();
  return results.map(({ slug, revision, content }) => ({ slug, revision, data: JSON.parse(content) as Article }));
}

const input = z.object({
  slug: z
    .string()
    .max(140)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  revision: z.number().int().nonnegative(),
  data: blogSchema.extend({ status: z.enum(['draft', 'published']) }),
});
function images(p: Article) {
  return [
    ...new Set(
      [p.image, p.detailImage, p.sidebarImage, p.wideImage, ...p.gallery, ...p.comments.map((c) => c.image)].filter(
        (x): x is string => !!x,
      ),
    ),
  ];
}
export async function saveArticle(db: D1Database, body: unknown, headers: Headers) {
  const error = (error: string, status = 400) => Response.json({ error }, { status, headers });
  const parsed = input.safeParse(body);
  if (!parsed.success) return error('Check the URL, required fields, images and date.');
  const { slug, revision, data } = parsed.data;
  if (
    ![data.title, data.intro, data.excerpt, data.author, ...data.sections.flatMap((s) => [s.title, s.text])].every(
      (s) => s.trim(),
    ) ||
    [data.category, ...data.tags].some((s) => !/[a-z0-9]/i.test(s) || s.length > 80) ||
    data.title.length > 180 ||
    data.gallery.length > 12 ||
    data.sections.length > 40
  )
    return error('Complete the article fields and use valid category and tag names.');
  if (data.recommendations === 'manual') {
    const ids = data.picks ?? [];
    const found = await db
      .prepare(
        "SELECT count(*) AS n FROM shop_products WHERE status='published' AND id IN (SELECT value FROM json_each(?))",
      )
      .bind(JSON.stringify(ids))
      .first<number>('n');
    if (!ids.length || found !== ids.length) return error('Choose one to four distinct published designs.');
  }
  const existing = await db.prepare('SELECT content FROM blog_posts WHERE slug=?').bind(slug).first<string>('content');
  if (
    !existing &&
    (await db.prepare("SELECT 1 FROM blog_posts,json_each(content,'$.aliases') WHERE value=?").bind(slug).first())
  )
    return error('This URL is reserved for an existing article.', 409);
  const current: Article | undefined = existing ? JSON.parse(existing) : undefined;
  data.aliases = current?.aliases ?? [];
  data.comments = current?.comments ?? [];
  data.updatedDate = today();
  const sources = images(data);
  const count = await db
    .prepare('SELECT count(*) AS n FROM blog_media WHERE src IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(sources))
    .first<number>('n');
  if (count !== sources.length) return error('Select uploaded blog images.');
  const content = JSON.stringify(data);
  const result =
    revision === 0
      ? await db
          .prepare('INSERT INTO blog_posts(slug,content) VALUES(?,?) ON CONFLICT(slug) DO NOTHING')
          .bind(slug, content)
          .run()
      : await db
          .prepare('UPDATE blog_posts SET content=?,revision=revision+1 WHERE slug=? AND revision=?')
          .bind(content, slug, revision)
          .run();
  if (!result.meta.changes) return error('This URL exists or the article changed. Reload before editing.', 409);
  return Response.json({ slug, revision: revision + 1, data }, { headers });
}
export async function addPhoto(db: D1Database, bucket: R2Bucket, bytes: ArrayBuffer) {
  webpDimensions(bytes);
  const file = crypto.randomUUID() + '.webp';
  const src = '/api/blog-media/' + file;
  await bucket.put('blog/' + file, bytes, { httpMetadata: { contentType: 'image/webp' } });
  await db
    .prepare('INSERT INTO blog_media(src,object_key) VALUES(?,?)')
    .bind(src, 'blog/' + file)
    .run();
  return src;
}

export async function photo(env: Cloudflare.Env, request: Request, file: string, admin = false) {
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  if (!/^[a-z0-9-]+\.webp$/.test(file)) return missing();
  const src = '/api/blog-media/' + file;
  const key = await env.SHOP_DB.prepare('SELECT object_key FROM blog_media WHERE src=?')
    .bind(src)
    .first<string>('object_key');
  if (!key) return missing();
  if (!admin) {
    const found = await env.SHOP_DB.prepare(
      `SELECT 1 FROM blog_posts p WHERE ${visible}
      AND (json_extract(content,'$.image')=?2 OR json_extract(content,'$.wideImage')=?2
        OR json_extract(content,'$.detailImage')=?2 OR json_extract(content,'$.sidebarImage')=?2
        OR EXISTS(SELECT 1 FROM json_each(p.content,'$.gallery') WHERE value=?2)
        OR EXISTS(SELECT 1 FROM json_each(p.content,'$.comments') WHERE json_extract(value,'$.image')=?2)) LIMIT 1`,
    )
      .bind(today(), src)
      .first();
    if (!found) return missing();
  }
  const bucket = env.SHOP_MEDIA;
  let object = await bucket.get(key);
  const original = (originals as Record<string, string>)[file];
  if (!object && original) {
    // Only the migration manifest can supply source paths. Never fetch editor-provided URLs.
    const asset = await env.ASSETS.fetch(new URL(original, request.url).href);
    if (!asset.ok || !asset.headers.get('content-type')?.startsWith('image/webp')) return missing();
    await bucket.put(key, await asset.arrayBuffer(), {
      httpMetadata: { contentType: 'image/webp' },
      onlyIf: { etagDoesNotMatch: '*' },
    });
    object = await bucket.get(key);
  }
  if (!object) return missing();
  return new Response(object.body, {
    headers: {
      'Content-Type': 'image/webp',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': admin ? 'private, no-store' : 'private, max-age=0, must-revalidate',
      'X-Blog-Storage': 'r2',
      ETag: object.httpEtag,
    },
  });
}
