import type { Catalogue, Product } from './catalogue';

// Legacy migration is one transaction. A concurrent initializer cannot overwrite live edits.
export async function initialize(db: D1Database, seed: Catalogue) {
  const token = crypto.randomUUID();
  const guard = 'EXISTS(SELECT 1 FROM shop_state WHERE token=?)';
  const batch = [
    db
      .prepare(
        'INSERT OR IGNORE INTO shop_state SELECT 1,?,? WHERE COALESCE((SELECT revision FROM shop_catalogue WHERE id=1),0)=? AND NOT EXISTS(SELECT 1 FROM shop_images)',
      )
      .bind(seed.revision, token, seed.revision),
    db
      .prepare('INSERT INTO shop_categories SELECT value,key FROM json_each(?) WHERE ' + guard)
      .bind(JSON.stringify(seed.categories), token),
    db
      .prepare('INSERT INTO shop_media(src,position) SELECT value,key FROM json_each(?) WHERE ' + guard)
      .bind(JSON.stringify(seed.media), token),
  ];
  for (let start = 0; start < seed.products.length; start += 100) {
    batch.push(
      db
        .prepare(
          `INSERT INTO shop_products(id,category,position,details)
      SELECT json_extract(value,'$.id'),json_extract(value,'$.category'),key+?,json_remove(value,'$.category')
      FROM json_each(?) WHERE ` + guard,
        )
        .bind(start, JSON.stringify(seed.products.slice(start, start + 100)), token),
    );
  }
  await db.batch(batch);
}

export function toProduct(row: { category: string; details: string }): Product {
  return { ...JSON.parse(row.details), category: row.category };
}

export async function readRows(db: D1Database, admin: boolean): Promise<Catalogue> {
  const [state, categories, products, media] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db.prepare('SELECT name FROM shop_categories ORDER BY position'),
    db.prepare(
      'SELECT category,details FROM shop_products ' + (admin ? '' : "WHERE status='published'") + ' ORDER BY position',
    ),
    db.prepare('SELECT src FROM shop_media WHERE ? ORDER BY position').bind(Number(admin)),
  ]);
  if (!state.results.length) throw Error('Missing catalogue state');
  return {
    revision: Number(state.results[0].revision),
    categories: categories.results.map((r) => String(r.name)),
    products: (products.results as { category: string; details: string }[]).map(toProduct),
    media: media.results.map((r) => String(r.src)),
  };
}

export async function flushDeletes(db: D1Database, bucket: R2Bucket) {
  const { results } = await db
    .prepare('SELECT object_key FROM shop_pending_deletes LIMIT 50')
    .all<{ object_key: string }>();
  if (!results.length) return;
  const keys = results.map((r) => r.object_key);
  // Uploads may also have a generated -sm thumbnail object; deleting a
  // non-existent key is a no-op for uploads that predate thumbnails.
  const expanded = [
    ...keys,
    ...keys
      .filter((key) => /^uploads\/[a-f0-9-]{36}\.webp$/.test(key))
      .map((key) => key.replace(/\.webp$/, '-sm.webp')),
  ];
  await bucket.delete(expanded);
  await db
    .prepare('DELETE FROM shop_pending_deletes WHERE object_key IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(keys))
    .run();
}
