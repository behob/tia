import { z } from 'astro/zod';
import { products } from '../../data/products';
import { designs } from './designs';
import { uploadId, type Catalogue, type Product } from './catalogue';

const label = z.string().trim().min(1).max(50);
const field = z.string().trim().max(120);
const action = z.discriminatedUnion('action', [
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
      ...(admin ? structuredClone(additions) : additions),
      ...data.products.filter((p) => /^\d+$/.test(p.id)),
    ];
    data.categories = [...new Set([...data.categories, ...additions.map((p) => p.category)])];
  }
  const media = admin
    ? (await db.prepare('SELECT id FROM shop_images ORDER BY uploaded DESC').all<{ id: string }>()).results
        .map((m) => mediaPath(m.id))
        .concat(originals)
    : [];
  return { products: data.products, categories: data.categories, revision: row?.revision ?? 0, media };
}

export class ShopError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export async function save(db: D1Database, body: unknown) {
  const parsed = z.object({ revision: z.number().int().nonnegative(), change: action }).safeParse(body);
  if (!parsed.success) throw new ShopError('Check the product details, category and price.');
  const { revision, change } = parsed.data;
  const current = await catalogue(db, true);
  const conflict = new ShopError('The catalogue changed in another window. Reload before editing again.', 409);
  if (revision !== current.revision) throw conflict;
  const { categories, products: items, media } = current;
  if (change.action === 'deleteImage') {
    const src = mediaPath(change.id);
    if (items.some((p) => p.images.includes(src)))
      throw new ShopError('Remove this image from all products and drafts before deleting it.', 409);
    // The reference check above is valid only while the catalogue revision is unchanged.
    const deleted = await db
      .prepare('DELETE FROM shop_images WHERE id=? AND COALESCE((SELECT revision FROM shop_catalogue WHERE id=1),0)=?')
      .bind(change.id, revision)
      .run();
    if (!deleted.meta.changes)
      throw new ShopError('The image or catalogue changed. Reload the library and try again.', 409);
    return { ...current, media: media.filter((path) => path !== src) };
  }
  if (change.action === 'category') {
    const { previous, name } = change;
    if (categories.some((c) => c !== previous && c.toLowerCase() === name.toLowerCase()))
      throw new ShopError('This category already exists.');
    if (previous) {
      if (!categories.includes(previous)) throw conflict;
      categories[categories.indexOf(previous)] = name;
      for (const p of items) if (p.category === previous) p.category = name;
    } else categories.push(name);
  } else if (change.action === 'removeCategory') {
    if (items.some((p) => p.category === change.name)) throw new ShopError('Move the products in this category first.');
    const index = categories.indexOf(change.name);
    if (index < 0) throw conflict;
    categories.splice(index, 1);
  } else if (change.action === 'discard') {
    const index = items.findIndex((p) => p.id === change.id && p.status === 'draft');
    if (index < 0) throw new ShopError('Only drafts can be deleted.');
    items.splice(index, 1);
  } else {
    const p = change.product;
    if (!categories.includes(p.category)) throw new ShopError('Select a category.');
    if (p.images.some((src) => !media.includes(src)) || new Set(p.images).size !== p.images.length)
      throw new ShopError('Choose distinct images from the library.');
    if (p.status === 'published' && (!p.description || !p.images.length))
      throw new ShopError('Add a description and cover image before publishing.');
    if (items.some((other) => other.id !== p.id && other.name.toLowerCase() === p.name.toLowerCase()))
      throw new ShopError('This product name is already used.');
    if (p.id) {
      const index = items.findIndex((other) => other.id === p.id);
      if (index < 0) throw conflict;
      if (/^\d+$/.test(p.id) && p.status === 'draft') throw new ShopError('Original shop pages must remain published.');
      items[index] = p;
    } else {
      p.id =
        (p.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 42)
          .replace(/^-|-$/g, '') || 'item') +
        '-' +
        crypto.randomUUID().slice(0, 8);
      items.unshift(p);
    }
  }
  const content = JSON.stringify({ categories, products: items, libraryImported: true });
  if (new TextEncoder().encode(content).length > 1500000)
    throw new ShopError('Catalogue storage limit reached. Contact the site administrator.');
  // Check references in the same statement as the write. An upload may have been
  // deleted after validation, including before the very first catalogue save.
  const ids = change.action === 'product' ? change.product.images.map(uploadId).filter(Boolean) : [];
  const available = '(SELECT count(*) FROM shop_images WHERE id IN (SELECT value FROM json_each(?))) = ?';
  const write =
    revision === 0
      ? db
          .prepare('INSERT OR IGNORE INTO shop_catalogue SELECT 1,1,? WHERE ' + available)
          .bind(content, JSON.stringify(ids), ids.length)
      : db
          .prepare('UPDATE shop_catalogue SET content=?,revision=revision+1 WHERE id=1 AND revision=? AND ' + available)
          .bind(content, revision, JSON.stringify(ids), ids.length);
  const result = await write.run();
  if (!result.meta.changes) throw conflict;
  return { ...current, revision: revision + 1 };
}

export async function upload(db: D1Database, bytes: ArrayBuffer) {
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
  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO shop_images VALUES(?,?,?,?,?)').bind(id, width, height, Date.now(), bytes).run();
  return mediaPath(id);
}

export async function imageResponse(db: D1Database, id: string, headers: Headers) {
  const row = await db
    .prepare('SELECT bytes FROM shop_images WHERE id=?')
    .bind(id)
    .first<{ bytes: ArrayBuffer | number[] }>();
  if (!row) return new Response(null, { status: 404, headers });
  headers.set('Content-Type', 'image/webp');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  return new Response(new Uint8Array(row.bytes), { headers });
}
