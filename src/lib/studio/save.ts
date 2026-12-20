import { filename } from './library';
import { galleryData } from './gallery';
import { webpDimensions, ShopError } from '../shop/store';
import { initialPage, newFields, validHub, readPages, type Fields } from './pages';

export function limit(key: string) {
  if (key === 'seoTitle') return 120;
  if (key === 'seoDescription') return 320;
  if (
    /^(overview|included|excluded|deliverables|process|requirements|materials|brief|concept|scope|challenge|solution|summary|planning|preparation|description|result|answer|featureText)/.test(
      key,
    )
  )
    return 4000;
  return 200;
}
export async function publish(db: D1Database, data: FormData) {
  const path = String(data.get('path'));
  const pages = await readPages(false, undefined, true);
  const current = pages.get(path);
  if (!current) throw new ShopError('Unknown page.', 404);
  const project = current.group === 'Portfolio';
  const original = initialPage(path) ?? { fields: newFields(project), group: current.group };
  const hub = current.hub ? String(data.get('hub')) : null;
  const position = hub ? Number(data.get('position')) : 1;
  const state = hub ? String(data.get('state')) : 'published';
  if (
    hub &&
    (!validHub(hub, project) ||
      !Number.isInteger(position) ||
      position < 1 ||
      position > 999 ||
      !['draft', 'published', 'archived'].includes(state))
  )
    throw new ShopError('Check listing, position and status.');
  if (current.hub && !hub) throw new ShopError('Choose a listing.');
  const revision = Number(data.get('revision'));
  if (!data.has('revision') || revision !== current.revision)
    throw new ShopError('Another editor saved first. Copy your changes and reload.', 409);
  const fields: Fields = {};
  const images: D1PreparedStatement[] = [];
  const gate = 'SELECT 1 FROM studio_pages WHERE path=? AND revision=? AND content=?';
  const uploads: { key: string; name: string; id: string; bytes: ArrayBuffer; width: number; height: number }[] = [];
  for (const [key, initial] of Object.entries(original.fields)) {
    const value = data.get(key);
    if (key === 'featured') fields.featured = value === 'yes' ? 'yes' : '';
    else if (key === 'gallery') {
      fields.gallery = await galleryData(db, path, value, original.group === 'Portfolio');
    } else if (key === 'related') {
      const links = data.getAll(key);
      if (
        links.length > 6 ||
        links.some((link) => {
          const target = typeof link === 'string' && pages.get(link);
          return !target || !target.fields.heroImage || target.group === original.group;
        })
      )
        throw new ShopError('Choose up to six related pages from the other section.');
      fields.related = [...new Set(links)].join(',');
    } else if (key.endsWith('Image')) {
      fields[key] = current.fields[key];
      if (data.has('restore-' + key)) fields[key] = initial;
      const asset = data.get('reuse-' + key);
      if (asset && !data.has('restore-' + key)) {
        const photo = await db
          .prepare('SELECT width,height FROM studio_files WHERE id=?')
          .bind(String(asset))
          .first<{ width: number; height: number }>();
        if (!photo || !/^[a-f0-9-]{36}$/.test(String(asset))) throw new ShopError('Choose an available studio image.');
        fields[key] = '/api/studio-image?asset=' + asset + '&w=' + photo.width + '&h=' + photo.height;
      }
      if (value instanceof File && value.size) {
        if (value.type !== 'image/webp' || value.size > 800000) throw new ShopError('Choose a WebP under 800 KB.');
        const bytes = await value.arrayBuffer();
        const { width, height } = webpDimensions(bytes);
        const id = crypto.randomUUID();
        fields[key] = '/api/studio-image?id=' + id + '&w=' + width + '&h=' + height;
        uploads.push({ key, name: filename(value), id, bytes, width, height });
      }
    } else {
      if (
        typeof value !== 'string' ||
        (key !== 'client' && initial !== '' && !value.trim()) ||
        value.length > limit(key)
      )
        throw new ShopError('Check the field ' + key + '.');
      fields[key] = value.trim();
    }
  }
  if (hub) {
    if (!fields.title) throw new ShopError('Enter a page title.');
    fields.seoTitle ||= fields.title.slice(0, 120);
    fields.seoDescription ||= fields.summary.slice(0, 320);
    if (state === 'published' && (!fields.summary || !fields.heroAlt || !fields.heroImage.startsWith('/api/')))
      throw new ShopError('Add an introduction, hero photograph and alternative text before publishing.');
    if (
      !fields.cardImage.startsWith('/api/') ||
      (fields.cardImage === current.fields.heroImage &&
        !data.get('reuse-cardImage') &&
        !uploads.some((u) => u.key === 'cardImage'))
    ) {
      fields.cardImage = fields.heroImage;
      fields.cardAlt = fields.heroAlt;
    }
    fields.cardAlt ||= fields.title;
  }
  if (fields.client && fields.client !== current.fields.client.trim() && data.get('clientPermission') !== 'confirmed')
    throw new ShopError('Confirm permission to publish the new client name or leave it blank.');
  const content = JSON.stringify(fields);
  const guard = [path, revision + 1, content];
  for (const { key, name, id, bytes, width, height } of uploads) {
    images.push(
      db
        .prepare(
          `INSERT INTO studio_images(path,field,id,photo,width,height,filename) SELECT ?,?,?,?,?,?,? WHERE EXISTS (${gate}) ON CONFLICT(path,field) DO UPDATE SET id=excluded.id,photo=excluded.photo,width=excluded.width,height=excluded.height,filename=excluded.filename`,
        )
        .bind(path, key, id, bytes, width, height, name, ...guard),
    );
  }
  for (const key of Object.keys(fields)) {
    if (
      key.endsWith('Image') &&
      (fields[key] === original.fields[key] || fields[key].startsWith('/api/studio-image?asset=')) &&
      current.fields[key] !== fields[key]
    ) {
      images.push(
        db.prepare(`DELETE FROM studio_images WHERE path=? AND field=? AND EXISTS (${gate})`).bind(path, key, ...guard),
      );
    }
  }
  // Activate only the selected images in the same transaction as the revision.
  if (fields.gallery) {
    const selected = "SELECT json_extract(value,'$.id') FROM json_each(?)";
    images.push(
      db
        .prepare(
          `UPDATE studio_gallery SET published=1 WHERE path=? AND published=0 AND id IN (${selected}) AND EXISTS (${gate})`,
        )
        .bind(path, fields.gallery, ...guard),
      db
        .prepare(
          `DELETE FROM studio_gallery WHERE path=? AND published=1 AND id NOT IN (${selected}) AND EXISTS (${gate})`,
        )
        .bind(path, fields.gallery, ...guard),
    );
  }
  // An abandoned upload may expire between validation and this transaction.
  const available = `NOT EXISTS (
    SELECT 1 FROM json_each(?) AS item WHERE NOT EXISTS (
      SELECT 1 FROM studio_gallery WHERE path=? AND id=json_extract(item.value,'$.id')
    )
  ) AND NOT EXISTS (SELECT 1 FROM json_each(?) f WHERE f.key LIKE '%Image' AND f.value LIKE '/api/studio-image?asset=%' AND NOT EXISTS(SELECT 1 FROM studio_files WHERE id=substr(f.value,instr(f.value,'=')+1,36)))`;
  const selection = [fields.gallery || '[]', path, content];
  const previous = JSON.stringify(
    Object.fromEntries(
      Object.entries(current.fields).filter(
        ([key]) => !key.endsWith('Image') && !['gallery', 'client', 'related', 'featured'].includes(key),
      ),
    ),
  );
  const write =
    revision === 0
      ? db
          .prepare(
            `INSERT INTO studio_pages(path,content,revision,previous_text) SELECT ?,?,1,? WHERE ${available} ON CONFLICT(path) DO NOTHING`,
          )
          .bind(path, content, previous, ...selection)
      : db
          .prepare(
            `UPDATE studio_pages SET content=?,previous_text=?,state=?,hub=?,position=?,revision=revision+1,updated=CURRENT_TIMESTAMP WHERE path=? AND revision=? AND ${available}`,
          )
          .bind(content, previous, state, hub, position, path, revision, ...selection);
  const [result] = await db.batch([write, ...images]);
  if (!result.meta.changes) throw new ShopError('Page changed or upload expired. Copy your changes and reload.', 409);
  return { revision: revision + 1, fields };
}
