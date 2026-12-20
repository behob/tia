import { ShopError } from '../shop/store';
export type Asset = { id: string; filename: string; description: string; usage: string };
export async function library(db: D1Database) {
  return (
    await db
      .prepare(
        `SELECT f.id,f.filename,coalesce(group_concat(DISTINCT u.description),'') description,coalesce(group_concat(DISTINCT u.path),'') usage
 FROM studio_files f LEFT JOIN studio_usage u ON f.id=u.id GROUP BY f.id ORDER BY f.filename,f.id`,
      )
      .all<Asset>()
  ).results;
}
export async function removeUnused(db: D1Database, id: string) {
  const r = await db
    .prepare('DELETE FROM studio_unused WHERE id=? AND NOT EXISTS (SELECT 1 FROM studio_usage WHERE id=?)')
    .bind(id, id)
    .run();
  if (!r.meta.changes) throw new ShopError('This file is still used or was already removed.', 409);
  return { removed: true };
}
export const filename = (file: File) => file.name.split(/[\\/]/).pop()?.slice(0, 140) || 'Photo';
