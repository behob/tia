import { toProduct } from './rows';

export async function adminPage(db: D1Database, params: URLSearchParams) {
  const view = params.get('view');
  const offset = Math.max(0, Math.min(1e7, Math.trunc(Number(params.get('offset')) || 0)));
  const category = params.get('category') || '',
    status = params.get('status') || '',
    query = (params.get('q') || '').trim().toLowerCase();
  const where = `WHERE (?1='' OR category=?1) AND (?2='' OR status=?2)
    AND (?3='' OR instr(lower(name),?3) OR instr(lower(category),?3) OR instr(lower(design_group),?3) OR instr(lower('TIA-'||id),?3))`;
  const limit = view === 'overview' ? 5 : view === 'products' ? 50 : 0;
  const [state, categories, counts, products, media] = await db.batch<Record<string, unknown>>([
    db.prepare(`SELECT revision,(SELECT count(*) FROM shop_products) AS total,
      (SELECT count(*) FROM shop_products WHERE status='published') AS published,
      (SELECT count(*) FROM shop_media) AS images FROM shop_state WHERE id=1`),
    db.prepare(
      view === 'categories'
        ? `SELECT c.name,count(p.id) AS total,coalesce(sum(p.status='published'),0) AS published,
      (SELECT i.src FROM shop_products s JOIN shop_product_images i ON i.product_id=s.id AND i.position=0
      WHERE s.category=c.name ORDER BY s.position LIMIT 1) AS cover FROM shop_categories c
      LEFT JOIN shop_products p ON p.category=c.name GROUP BY c.name ORDER BY c.position`
        : 'SELECT name FROM shop_categories ORDER BY position',
    ),
    db.prepare('SELECT count(*) AS matches FROM shop_products ' + where).bind(category, status, query),
    db
      .prepare('SELECT category,details FROM shop_products ' + where + ' ORDER BY position LIMIT ?4 OFFSET ?5')
      .bind(category, status, query, limit, offset),
    db
      .prepare(
        `SELECT m.src,(SELECT json_group_array(p.name) FROM shop_product_images i
      JOIN shop_products p ON p.id=i.product_id WHERE i.src=m.src) AS names
      FROM shop_media m ORDER BY m.position LIMIT ? OFFSET ?`,
      )
      .bind(view === 'media' ? 60 : 0, offset),
  ]);
  return {
    ...state.results[0],
    ...counts.results[0],
    categories: categories.results.map((r) => r.name),
    summaries: Object.fromEntries(categories.results.map((r) => [r.name, r])),
    products: (products.results as { category: string; details: string }[]).map(toProduct),
    media: media.results.map((r) => r.src),
    usage: Object.fromEntries(media.results.map((r) => [r.src, JSON.parse(String(r.names))])),
  };
}
