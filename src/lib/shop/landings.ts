import { categoryUrl } from './taxonomy';

export interface Landing {
  category: string;
  collection: string;
  path: string;
  aliases: string[];
  title: string;
  description: string;
}
export async function landings(db: D1Database) {
  const { results } = await db
    .prepare('SELECT * FROM shop_landings')
    .all<Omit<Landing, 'aliases'> & { aliases: string }>();
  return results.map((r) => ({ ...r, aliases: JSON.parse(r.aliases) as string[] }));
}
export function pathFor(rows: Landing[], category: string, group?: string | null) {
  const known = rows.find((r) => r.category === category && r.collection === (group || ''));
  if (known) return known.path;
  const parent = rows.find((r) => r.category === category && !r.collection);
  const derived = categoryUrl(category, group);
  return parent ? derived.replace(categoryUrl(category), parent.path) : derived;
}
export async function allLandings(db: D1Database) {
  const saved = await landings(db);
  const { results } = await db
    .prepare(
      `SELECT name AS category,'' AS collection FROM shop_categories
 UNION SELECT category,design_group FROM shop_products WHERE design_group<>'' ORDER BY category,collection`,
    )
    .all<{ category: string; collection: string }>();
  return results.map(
    ({ category, collection }) =>
      saved.find((r) => r.category === category && r.collection === collection) ?? {
        category,
        collection,
        path: pathFor(saved, category, collection),
        aliases: [],
        title: '',
        description: '',
      },
  );
}
export function conflicts(rows: Landing[], category: string, group = '', exclude?: Landing) {
  const path = categoryUrl(category, group);
  return (
    path.includes('//') ||
    rows.some((r) => r !== exclude && [r.path, ...r.aliases, categoryUrl(r.category, r.collection)].includes(path))
  );
}
export function storeLanding(db: D1Database, row: Landing, token: string, newGroup = row.collection) {
  return db
    .prepare(
      `INSERT INTO shop_landings(category,collection,path,aliases,title,description)
 SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM shop_state WHERE token=?)
 ON CONFLICT(path) DO UPDATE SET collection=excluded.collection,aliases=excluded.aliases,title=excluded.title,description=excluded.description`,
    )
    .bind(
      row.category,
      newGroup,
      row.path,
      JSON.stringify([...new Set([...row.aliases, categoryUrl(row.category, row.collection)])]),
      row.title,
      row.description,
      token,
    );
}
