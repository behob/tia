import { filename } from './library';
import { webpDimensions, ShopError } from '../shop/store';
import { readPages } from './pages';
import { galleryItems, maxGallery, type Photo } from './details';

async function image(file: FormDataEntryValue | null, small = false) {
  if (!(file instanceof File) || file.type !== 'image/webp' || file.size > (small ? 160000 : 800000))
    throw new ShopError('Choose a smaller WebP photograph.');
  const bytes = await file.arrayBuffer();
  const { width, height } = webpDimensions(bytes);
  if (small && Math.max(width, height) > 640) throw new ShopError('Thumbnail exceeds 640 pixels.');
  return { bytes, width, height };
}
export async function uploadGallery(db: D1Database, data: FormData) {
  const path = String(data.get('path'));
  if (!(await readPages(false, [path], true)).get(path)?.fields.heroImage) throw new ShopError('Choose a detail page.');
  const revision = data.get('revision');
  if (typeof revision !== 'string' || !/^\d+$/.test(revision) || !Number.isSafeInteger(Number(revision)))
    throw new ShopError('Reload this page before uploading.');
  const photo = await image(data.get('photo'));
  const thumb = await image(data.get('thumbnail'), true);
  const id = crypto.randomUUID();
  const [, result] = await db.batch([
    db.prepare("DELETE FROM studio_gallery WHERE published=0 AND created<datetime('now','-1 day')"),
    db
      .prepare(
        `INSERT INTO studio_gallery(id,path,photo,thumbnail,width,height,filename)
 SELECT ?,?,?,?,?,?,? WHERE COALESCE((SELECT revision FROM studio_pages WHERE path=?),0)=?`,
      )
      .bind(
        id,
        path,
        photo.bytes,
        thumb.bytes,
        photo.width,
        photo.height,
        filename(data.get('photo') as File),
        path,
        Number(revision),
      ),
  ]);
  if (!result.meta.changes) throw new ShopError('This page changed. Reload before uploading.', 409);
  return { id };
}
export async function galleryData(db: D1Database, path: string, value: FormDataEntryValue | null, project: boolean) {
  const fail = () => new ShopError('Check the gallery images, descriptions and before/after pair.');
  if (typeof value !== 'string' || !value || value.length > 30000) throw fail();
  let photos: Photo[];
  try {
    photos = galleryItems(value);
  } catch {
    throw fail();
  }
  if (!Array.isArray(photos) || photos.length > maxGallery(project)) throw fail();
  const ids = new Set<string>();
  for (const p of photos) {
    if (
      !p ||
      typeof p.id !== 'string' ||
      !/^[0-9a-f-]{36}$/.test(p.id) ||
      ids.has(p.id) ||
      typeof p.alt !== 'string' ||
      !p.alt.trim() ||
      p.alt.length > 200 ||
      typeof p.caption !== 'string' ||
      p.caption.length > 300 ||
      !(project ? ['', 'Before', 'After'] : ['']).includes(p.role)
    )
      throw fail();
    ids.add(p.id);
  }
  const roles = photos.map((p) => p.role).filter(Boolean);
  if (roles.length && (roles.length !== 2 || new Set(roles).size !== 2)) throw fail();
  if (!photos.length) return '[]';
  const { results } = await db
    .prepare('SELECT id,width,height FROM studio_gallery WHERE path=? AND id IN (SELECT value FROM json_each(?))')
    .bind(path, JSON.stringify([...ids]))
    .all<{ id: string; width: number; height: number }>();
  if (results.length !== photos.length) throw fail();
  return JSON.stringify(
    photos.map(({ id, alt, caption, role }) => ({
      ...results.find((r) => r.id === id)!,
      alt: alt.trim(),
      caption: caption.trim(),
      role,
    })),
  );
}
