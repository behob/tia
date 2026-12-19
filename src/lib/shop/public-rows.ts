import { toProduct } from './rows';
import type { Product } from './catalogue';

export async function publishedProduct(db: D1Database, id: string) {
  const row = await db
    .prepare("SELECT category,details FROM shop_products WHERE status='published' AND id=?")
    .bind(id)
    .first<{ category: string; details: string }>();
  return row ? toProduct(row) : null;
}

export async function publicCatalogue(db: D1Database, id: string | null, cards: boolean) {
  const revision = db.prepare('SELECT revision FROM shop_state WHERE id=1');
  if (id) {
    const [state, items] = await db.batch<Record<string, unknown>>([
      revision,
      db
        .prepare(
          `SELECT category,details FROM shop_products WHERE status='published'
      AND EXISTS(SELECT 1 FROM shop_products WHERE id=?1 AND status='published')
      ORDER BY id=?1 DESC,category=(SELECT category FROM shop_products WHERE id=?1) DESC,position LIMIT 5`,
        )
        .bind(id),
    ]);
    if (!items.results.length) return null;
    return {
      revision: state.results[0].revision,
      products: (items.results as { category: string; details: string }[]).map(toProduct),
    };
  }
  // Keep the compact search index for instant local filtering, including enquiries and bookmarked filters.
  const columns = cards
    ? `id,name,category,design_group,price,json_extract(details,'$.alt') AS alt,
    json_extract(details,'$.estimate') AS estimate,json_extract(details,'$.images[0]') AS cover`
    : 'category,details';
  const [state, items] = await db.batch<Record<string, unknown>>([
    revision,
    db.prepare('SELECT ' + columns + " FROM shop_products WHERE status='published' ORDER BY position"),
  ]);
  return {
    revision: state.results[0].revision,
    products: cards
      ? items.results.map(({ id, name, category, design_group, price, alt, estimate, cover }) => ({
          id,
          name,
          category,
          group: design_group ?? undefined,
          price,
          alt,
          estimate: estimate == null ? undefined : Boolean(estimate),
          images: [cover],
        }))
      : (items.results as { category: string; details: string }[]).map(toProduct),
  };
}

export async function directory(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT p.id,p.name,p.category,p.price,json_extract(p.details,'$.estimate') AS estimate
   FROM shop_products p JOIN shop_categories c ON c.name=p.category
   WHERE p.status='published' ORDER BY c.position,p.position`,
    )
    .all<Pick<Product, 'id' | 'name' | 'category' | 'price'> & { estimate: number | null }>();
  const visible = results.map((r) => ({ ...r, estimate: Boolean(r.estimate) }));
  return { visible, categories: [...new Set(visible.map((r) => r.category))] };
}
