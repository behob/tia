import { allLandings, conflicts, storeLanding } from './landings';
import { z } from 'astro/zod';
import { products } from '../../data/products';
import { designs } from './designs';
import { initialize, readRows, flushDeletes } from './rows';
import { type Catalogue, type Product } from './catalogue';

const label = z.string().trim().min(1).max(50);
const field = z.string().trim().max(120);
const action = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('landing'),
    category: label,
    collection: field,
    name: field,
    title: z.string().trim().max(110),
    description: z.string().trim().max(250),
  }),
  z.object({ action: z.literal('category'), name: label, previous: label.optional() }),
  z.object({ action: z.literal('removeCategory'), name: label }),
  z.object({ action: z.literal('deleteImage'), id: z.uuid(), confirmed: z.literal(true) }),
  z.object({ action: z.literal('discard'), id: z.string() }),
  z.object({
    action: z.literal('product'),
    product: z.object({
      id: z.string().max(60),
      name: z.string().trim().min(1).max(80),
      category: label,
      group: field.optional(),
      estimate: z.boolean().optional(),
      scope: z.string().trim().max(400).optional(),
      description: z.string().trim().max(1500),
      images: z.array(z.string().max(160)).max(6),
      alt: field,
      material: field,
      dimensions: field,
      finish: field,
      price: z.number().positive().max(99999999).multipleOf(0.01).nullable(),
      status: z.enum(['published', 'draft']),
    }),
  }),
]);
const seed: Product[] = products.map(({ id, data }) => ({
  id,
  name: data.name,
  description: data.description,
  category: data.category,
  images: [data.image],
  alt: '',
  material: '',
  dimensions: '',
  finish: '',
  price: null,
  status: 'published',
}));
const originals = [...seed, ...designs].map((p) => p.images[0]);
export const mediaPath = (id: string) => '/api/shop/' + id + '.webp';
export async function catalogue(db: D1Database, admin = false): Promise<Catalogue> {
  await ensureReady(db);
  return readRows(db, admin);
}
// Memoise readiness per isolate: once the catalogue tables exist they stay
// ready, so repeat requests skip the probe query. The promise itself is
// cached (concurrent callers share one initialisation) and evicted on
// rejection so a transient failure does not poison the isolate.
const readyByDb = new WeakMap<D1Database, Promise<void>>();
export function ensureReady(db: D1Database): Promise<void> {
  let pending = readyByDb.get(db);
  if (!pending) {
    pending = initializeIfNeeded(db);
    readyByDb.set(db, pending);
    pending.catch(() => {
      if (readyByDb.get(db) === pending) readyByDb.delete(db);
    });
  }
  return pending;
}
async function initializeIfNeeded(db: D1Database) {
  if (await db.prepare('SELECT id FROM shop_state WHERE id=1').first()) return;
  const row = await db
    .prepare('SELECT revision,content FROM shop_catalogue WHERE id=1')
    .first<{ revision: number; content: string }>();
  const data: Pick<Catalogue, 'products' | 'categories'> & { libraryImported?: boolean } = row
    ? JSON.parse(row.content)
    : { products: structuredClone(seed), categories: [...new Set(seed.map((p) => p.category))] };
  // Existing catalogues already contain the original nine items. Merge only until
  // the first successful edit, so unpublished or deleted designs never reappear.
  if (!data.libraryImported) {
    const existing = new Set(data.products.map((p) => p.id));
    const additions = designs.filter((p) => !existing.has(p.id));
    data.products = [
      ...data.products.filter((p) => !/^\d+$/.test(p.id)),
      ...additions,
      ...data.products.filter((p) => /^\d+$/.test(p.id)),
    ];
    data.categories = [...new Set([...data.categories, ...additions.map((p) => p.category)])];
  }
  await initialize(db, {
    products: data.products,
    categories: data.categories,
    revision: row?.revision ?? 0,
    media: originals,
  });
}
export class ShopError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
const conflict = () => new ShopError('The catalogue changed in another window. Reload before editing again.', 409);

export async function save(db: D1Database, bucket: R2Bucket, body: unknown, compact = false) {
  const parsed = z.object({ revision: z.number().int().nonnegative(), change: action }).safeParse(body);
  if (!parsed.success) throw new ShopError('Check product details, category and price.');
  const { revision, change } = parsed.data;
  const state = await db.prepare('SELECT revision FROM shop_state WHERE id=1').first<{ revision: number }>();
  if (state?.revision !== revision) throw conflict();
  const complete = (next: number) => (compact ? { revision: next } : readRows(db, true));
  if (change.action === 'deleteImage') {
    const result = await db
      .prepare(
        `DELETE FROM shop_media WHERE src=? AND object_key IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM shop_product_images i WHERE i.src=shop_media.src)
      AND EXISTS(SELECT 1 FROM shop_state WHERE revision=?)`,
      )
      .bind(mediaPath(change.id), revision)
      .run();
    if (!result.meta.changes)
      throw new ShopError(
        'Remove this image from all products and drafts before deleting it, or reload the library.',
        409,
      );
    // Public and private reads already deny access. Retry interrupted R2 cleanup on subsequent admin requests.
    await flushDeletes(db, bucket).catch(() => console.error('Shop media cleanup pending'));
    return complete(revision);
  }
  const token = crypto.randomUUID();
  const guard = 'EXISTS(SELECT 1 FROM shop_state WHERE token=?)';
  let mutation: D1PreparedStatement;
  let images: string[] = [];
  const extra: D1PreparedStatement[] = [];
  const collision = () => new ShopError('This public URL is already reserved or invalid. Choose a different name.');
  if (change.action === 'landing') {
    const rows = await allLandings(db);
    const row = rows.find((r) => r.category === change.category && r.collection === change.collection);
    if (!row) throw conflict();
    row.title = change.title;
    row.description = change.description;
    if (row.collection && change.name !== row.collection) {
      if (!change.name || conflicts(rows, row.category, change.name, row)) throw collision();
      extra.push(storeLanding(db, row, token, change.name));
      mutation = db
        .prepare(
          "UPDATE shop_products SET details=json_set(details,'$.group',?) WHERE category=? AND design_group=? AND " +
            guard,
        )
        .bind(change.name, row.category, row.collection, token);
    } else mutation = storeLanding(db, row, token);
  } else if (change.action === 'category') {
    const { previous, name } = change;
    const rows = await allLandings(db);
    if (
      conflicts(
        rows,
        name,
        '',
        rows.find((r) => r.category === previous && !r.collection),
      )
    )
      throw collision();
    if (previous && previous !== name)
      for (const row of rows.filter((r) => r.category === previous)) extra.push(storeLanding(db, row, token));
    const duplicate = await db
      .prepare('SELECT name FROM shop_categories WHERE name=? COLLATE NOCASE')
      .bind(name)
      .first<{ name: string }>();
    if (duplicate && duplicate.name !== previous) throw new ShopError('This category already exists.');
    if (previous) {
      if (!(await db.prepare('SELECT 1 FROM shop_categories WHERE name=? COLLATE BINARY').bind(previous).first()))
        throw conflict();
      mutation = db.prepare('UPDATE shop_categories SET name=? WHERE name=? AND ' + guard).bind(name, previous, token);
    } else
      mutation = db
        .prepare(
          'INSERT INTO shop_categories SELECT ?,COALESCE((SELECT max(position)+1 FROM shop_categories),0) WHERE ' +
            guard,
        )
        .bind(name, token);
  } else if (change.action === 'removeCategory') {
    if (await db.prepare('SELECT 1 FROM shop_products WHERE category=? LIMIT 1').bind(change.name).first())
      throw new ShopError('Move products in this category first.');
    if (!(await db.prepare('SELECT 1 FROM shop_categories WHERE name=? COLLATE BINARY').bind(change.name).first()))
      throw conflict();
    mutation = db.prepare('DELETE FROM shop_categories WHERE name=? AND ' + guard).bind(change.name, token);
  } else if (change.action === 'discard') {
    if (!(await db.prepare("SELECT 1 FROM shop_products WHERE id=? AND status='draft'").bind(change.id).first()))
      throw new ShopError('Only drafts can be deleted.');
    mutation = db
      .prepare("DELETE FROM shop_products WHERE id=? AND status='draft' AND " + guard)
      .bind(change.id, token);
  } else {
    const p = change.product;
    images = p.images;
    if (p.group) {
      const rows = await allLandings(db);
      const same = rows.find((r) => r.category === p.category && r.collection === p.group);
      if (!same && conflicts(rows, p.category, p.group)) throw collision();
    }
    if (!(await db.prepare('SELECT 1 FROM shop_categories WHERE name=? COLLATE BINARY').bind(p.category).first()))
      throw new ShopError('Select a category.');
    if (
      new Set(images).size !== images.length ||
      (images.length &&
        (await db
          .prepare('SELECT count(*) FROM shop_media WHERE src IN (SELECT value FROM json_each(?))')
          .bind(JSON.stringify(images))
          .first<number>('count(*)')) !== images.length)
    )
      throw new ShopError('Choose distinct images from the library.');
    if (p.status === 'published' && (!p.description || !images.length))
      throw new ShopError('Add a description and cover image before publishing.');
    if (
      await db.prepare('SELECT 1 FROM shop_products WHERE name=? COLLATE NOCASE AND id<>?').bind(p.name, p.id).first()
    )
      throw new ShopError('This product name is already used.');
    const existing = Boolean(p.id);
    if (existing) {
      if (!(await db.prepare('SELECT 1 FROM shop_products WHERE id=?').bind(p.id).first())) throw conflict();
      if (/^\d+$/.test(p.id) && p.status === 'draft') throw new ShopError('Original shop pages must remain published.');
    } else
      p.id =
        (p.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 42)
          .replace(/^-|-$/g, '') || 'item') +
        '-' +
        crypto.randomUUID().slice(0, 8);
    const { category, ...details } = p;
    mutation = existing
      ? db
          .prepare('UPDATE shop_products SET category=?, details=? WHERE id=? AND ' + guard)
          .bind(category, JSON.stringify(details), p.id, token)
      : db
          .prepare(
            'INSERT INTO shop_products(id,category,details,position) SELECT ?,?,?,COALESCE((SELECT min(position)-1 FROM shop_products),0) WHERE ' +
              guard,
          )
          .bind(p.id, category, JSON.stringify(details), token);
  }
  // Both statements run atomically. A stale writer cannot acquire the token or change any rows.
  const [result] = await db.batch([
    db
      .prepare(
        `UPDATE shop_state SET revision=revision+1,token=? WHERE id=1 AND revision=?
      AND (SELECT count(*) FROM shop_media WHERE src IN (SELECT value FROM json_each(?)))=?`,
      )
      .bind(token, revision, JSON.stringify(images), images.length),
    ...extra,
    mutation,
  ]);
  if (!result.meta.changes) throw conflict();
  return complete(revision + 1);
}

export function webpDimensions(bytes: ArrayBuffer) {
  const data = new DataView(bytes);
  const text = (at: number) => String.fromCharCode(...new Uint8Array(bytes, at, 4));
  if (
    bytes.byteLength < 30 ||
    text(0) !== 'RIFF' ||
    text(8) !== 'WEBP' ||
    data.getUint32(4, true) + 8 !== bytes.byteLength
  )
    throw new ShopError('Expected a WebP image.');
  let width = 0,
    height = 0;
  // Canvas exports can include an ICC profile or an alpha plane.
  let offset = 12;
  if (text(offset) === 'VP8X' && data.getUint32(16, true) === 10) {
    const flags = data.getUint8(20);
    if (flags & ~0x30) throw new ShopError('Choose a still WebP photograph.');
    offset = 30;
    for (const [flag, kind] of [
      [32, 'ICCP'],
      [16, 'ALPH'],
    ] as const) {
      if (!(flags & flag)) continue;
      if (offset + 8 > bytes.byteLength || text(offset) !== kind) throw new ShopError('Invalid WebP image.');
      const size = data.getUint32(offset + 4, true);
      offset += 8 + size + (size % 2);
    }
  }
  if (
    offset + 18 <= bytes.byteLength &&
    text(offset) === 'VP8 ' &&
    data.getUint16(offset + 11) === 0x9d01 &&
    data.getUint8(offset + 13) === 0x2a
  ) {
    const length = data.getUint32(offset + 4, true);
    if (offset + 8 + length + (length % 2) !== bytes.byteLength) throw new ShopError('Invalid image length.');
    width = data.getUint16(offset + 14, true) & 16383;
    height = data.getUint16(offset + 16, true) & 16383;
    if (
      offset !== 12 &&
      (width !== 1 + (data.getUint32(24, true) & 0xffffff) || height !== 1 + (data.getUint32(26, true) >>> 8))
    )
      throw new ShopError('Invalid image dimensions.');
  }
  if (!width || !height || Math.max(width, height) > 1600)
    throw new ShopError('Use a still photograph up to 1600 pixels.');
  return { width, height };
}

export async function upload(db: D1Database, bucket: R2Bucket, bytes: ArrayBuffer) {
  const { width, height } = webpDimensions(bytes);
  const id = crypto.randomUUID();
  const key = 'uploads/' + id + '.webp';
  await bucket.put(key, bytes, {
    sha256: await crypto.subtle.digest('SHA-256', bytes),
    httpMetadata: { contentType: 'image/webp' },
  });
  try {
    await db
      .prepare(
        `INSERT INTO shop_media(src,object_key,width,height,position)
       SELECT ?,?,?,?,COALESCE(min(position)-1,0) FROM shop_media`,
      )
      .bind(mediaPath(id), key, width, height)
      .run();
  } catch (error) {
    // Do not remove a committed upload if only the D1 response was interrupted.
    if (!(await db.prepare('SELECT 1 FROM shop_media WHERE src=?').bind(mediaPath(id)).first()))
      await bucket.delete(key);
    throw error;
  }
  return mediaPath(id);
}

const thumbnailKey = (key: string) => key.replace(/\.webp$/, '-sm.webp');

// Store the optional card thumbnail for an existing upload. The full image
// remains authoritative; serving falls back to it when no thumbnail exists.
export async function saveThumbnail(db: D1Database, bucket: R2Bucket, id: string, bytes: ArrayBuffer) {
  const { width, height } = webpDimensions(bytes);
  if (Math.max(width, height) > 480) throw new ShopError('Thumbnail image too large.');
  const row = await db
    .prepare('SELECT object_key FROM shop_media WHERE src=? AND object_key IS NOT NULL')
    .bind(mediaPath(id))
    .first<{ object_key: string }>();
  // Only dashboard uploads get generated thumbnails. Seeded design media
  // already has its own -sm variant and must never be overwritten here.
  if (!row || row.object_key !== 'uploads/' + id + '.webp') throw new ShopError('Upload not found.', 404);
  if (!(await bucket.head(row.object_key))) throw new ShopError('Upload not found.', 404);
  const key = thumbnailKey(row.object_key);
  await bucket.put(key, bytes, {
    sha256: await crypto.subtle.digest('SHA-256', bytes),
    httpMetadata: { contentType: 'image/webp' },
  });
  return mediaPath(id).replace(/\.webp$/, '-sm.webp');
}

export async function imageResponse(
  db: D1Database,
  bucket: R2Bucket,
  id: string,
  headers: Headers,
  admin = false,
  thumb = false,
) {
  const row = await db
    .prepare(
      `SELECT object_key FROM shop_media m WHERE src=? AND object_key IS NOT NULL
    AND (? OR EXISTS (SELECT 1 FROM shop_product_images i JOIN shop_products p ON p.id=i.product_id
      WHERE i.src=m.src AND p.status='published'))`,
    )
    .bind(mediaPath(id), Number(admin))
    .first<{ object_key: string }>();
  let file = row ? await bucket.get(thumb ? thumbnailKey(row.object_key) : row.object_key) : null;
  if (thumb && !file && row) file = await bucket.get(row.object_key);
  if (!file) return new Response(null, { status: 404, headers });
  headers.set('Content-Type', 'image/webp');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  headers.set('Cache-Control', 'private, no-store');
  return new Response(file.body, { headers });
}
