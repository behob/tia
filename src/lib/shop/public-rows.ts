import { toProduct } from './rows';
import type { Product, QuoteCard, ShopCard } from './catalogue';

// A recent tile only needs its label and cover. Never return draft rows.
export async function recentCards(db: D1Database, ids: string[]) {
  const { results } = await db
    .prepare(
      "SELECT p.id,p.name,json_extract(p.details,'$.images[0]') AS cover FROM json_each(?) j CROSS JOIN shop_products p ON p.id=j.value WHERE p.status='published' ORDER BY j.key",
    )
    .bind(JSON.stringify(ids))
    .all<{ id: string; name: string; cover: string }>();
  return { products: results };
}

// Up to twelve published designs, ordered by the caller's recent history.
export async function historyCards(db: D1Database, ids: string[]) {
  const { results } = await db
    .prepare(
      `SELECT p.id,p.name,p.category,p.price,json_extract(p.details,'$.alt') AS alt,json_extract(p.details,'$.estimate') AS estimate,json_extract(p.details,'$.images[0]') AS cover FROM json_each(?) j CROSS JOIN shop_products p ON p.id=j.value WHERE p.status='published' ORDER BY j.key`,
    )
    .bind(JSON.stringify(ids))
    .all<{
      id: string;
      name: string;
      category: string;
      price: number | null;
      alt: string;
      estimate: number | null;
      cover: string;
    }>();
  return {
    products: results.map(({ cover, estimate, ...card }) => ({ ...card, estimate: !!estimate, images: [cover] })),
  };
}

// One slot per validated ID, including unavailable lines. Drive indexed lookups from the short list.
export async function quoteCards(db: D1Database, ids: string[]) {
  const { results } = await db
    .prepare(
      "SELECT p.id,p.name,p.price FROM json_each(?) j CROSS JOIN shop_products p ON p.id=j.value WHERE p.status='published'",
    )
    .bind(JSON.stringify(ids))
    .all<QuoteCard>();
  return { products: ids.map((id) => results.find((card) => card.id === id) ?? null) };
}

// Cheap revalidation pre-check: current revision, but only when the given
// product (if any) is published. Returns null for drafts/missing items so
// callers fall through to a 404 and never answer 304 for them.
export async function publicRevision(db: D1Database, publishedId?: string): Promise<number | null> {
  const row = await db
    .prepare(
      `SELECT revision FROM shop_state WHERE id=1
       AND (?1 IS NULL OR EXISTS(SELECT 1 FROM shop_products WHERE id=?1 AND status='published'))`,
    )
    .bind(publishedId ?? null)
    .first<{ revision: number }>();
  return row ? Number(row.revision) : null;
}

export async function publishedShopRevision(db: D1Database) {
  const row = await db
    .prepare(
      "SELECT revision FROM shop_state WHERE id=1 AND EXISTS(SELECT 1 FROM shop_products WHERE status='published')",
    )
    .first<{ revision: number }>();
  return row?.revision ?? null;
}

export async function productSelection(db: D1Database, id: string) {
  const revision = db.prepare('SELECT revision FROM shop_state WHERE id=1');
  // Keep the requested design first, then prioritise matching types within its category.
  const [state, items] = await db.batch<Record<string, unknown>>([
    revision,
    db
      .prepare(
        `SELECT p.category,p.details FROM shop_products current
           JOIN shop_products p ON p.category=current.category
           WHERE current.id=?1 AND current.status='published' AND p.status='published'
           ORDER BY p.id=current.id DESC, p.design_group IS current.design_group DESC,
       (p.price IS NOT NULL AND current.price IS NOT NULL) DESC, abs(p.price-current.price),
       p.position < current.position, p.position LIMIT 5`,
      )
      .bind(id),
  ]);
  if (!items.results.length) return null;
  return {
    revision: Number(state.results[0].revision),
    products: (items.results as { category: string; details: string }[]).map(toProduct),
  };
}

export async function publicCatalogue(db: D1Database, id: string | null, cards: boolean) {
  if (id) return productSelection(db, id);
  const revision = db.prepare('SELECT revision FROM shop_state WHERE id=1');
  // Keep the compact search index for instant local filtering, including enquiries and bookmarked filters.
  const columns = cards
    ? `id,name,category,design_group,price,json_extract(details,'$.material') AS material,json_extract(details,'$.finish') AS finish,json_extract(details,'$.alt') AS alt,
    json_extract(details,'$.estimate') AS estimate,json_extract(details,'$.images[0]') AS cover`
    : 'category,details';
  const [state, items] = await db.batch<Record<string, unknown>>([
    revision,
    db.prepare('SELECT ' + columns + " FROM shop_products WHERE status='published' ORDER BY position"),
  ]);
  return {
    revision: Number(state.results[0].revision),
    products: cards
      ? items.results.map(({ id, name, category, design_group, price, alt, estimate, cover, material, finish }) => ({
          material: material || undefined,
          finish: finish || undefined,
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

// First page of the published catalogue in catalogue (position) order,
// with the published total and revision. Used to server-render the first
// /shop/ grid; the client then enhances with the full compact index.
export async function catalogueFirstPage(db: D1Database, limit: number) {
  const [state, items, totals, features] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db
      .prepare(
        `SELECT id,name,category,design_group,price,json_extract(details,'$.alt') AS alt,
                json_extract(details,'$.estimate') AS estimate,json_extract(details,'$.images[0]') AS cover
         FROM shop_products WHERE status='published' ORDER BY position LIMIT ?1`,
      )
      .bind(limit),
    db.prepare("SELECT category, count(*) AS total FROM shop_products WHERE status='published' GROUP BY category"),
    db.prepare(`SELECT category, json_extract(details,'$.images[0]') AS cover FROM (
    SELECT category,details,row_number() OVER (PARTITION BY category ORDER BY position,id) AS rank
    FROM shop_products WHERE status='published' AND category IN ('Kitchen','Bathroom','Bedroom')
    ) WHERE rank=1 ORDER BY category`),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  return {
    revision: Number(state.results[0].revision),
    categories: totals.results.map((row) => ({ name: String(row.category), count: Number(row.total) })),
    total: totals.results.reduce((sum, row) => sum + Number(row.total), 0),
    features: features.results as { category: string; cover: string }[],
    products: (
      items.results as {
        id: string;
        name: string;
        category: string;
        design_group: string | null;
        price: number | null;
        alt?: string;
        estimate: number | null;
        cover: string;
      }[]
    ).map(({ id, name, category, design_group, price, alt, estimate, cover }): ShopCard => ({
      id,
      name,
      category,
      group: design_group ?? undefined,
      price,
      alt: alt ?? '',
      estimate: estimate == null ? undefined : Boolean(estimate),
      images: [cover],
    })),
  };
}

export async function directory(db: D1Database) {
  const [state, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db.prepare(
      `SELECT p.id,p.name,p.category,p.price,json_extract(p.details,'$.estimate') AS estimate
   FROM shop_products p JOIN shop_categories c ON c.name=p.category
   WHERE p.status='published' ORDER BY c.position,p.position`,
    ),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  const results = items.results as (Pick<Product, 'id' | 'name' | 'category' | 'price'> & {
    estimate: number | null;
  })[];
  const visible = results.map((r) => ({ ...r, estimate: Boolean(r.estimate) }));
  return {
    visible,
    categories: [...new Set(visible.map((r) => r.category))],
    revision: Number(state.results[0].revision),
  };
}

export async function shopSitemap(db: D1Database) {
  const [state, items, taxonomy] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db.prepare("SELECT id FROM shop_products WHERE status='published' ORDER BY position"),
    db.prepare(
      `SELECT category, design_group AS grp, count(*) AS total
       FROM shop_products WHERE status='published'
       GROUP BY category, design_group`,
    ),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  return {
    revision: Number(state.results[0].revision),
    ids: (items.results as { id: string }[]).map((row) => row.id),
    taxonomy: (taxonomy.results as { category: string; grp: string | null; total: number }[]).map((row) => ({
      category: row.category,
      group: row.grp,
      total: Number(row.total),
    })),
  };
}

export interface TaxonomyRow {
  category: string;
  group: string | null;
  total: number;
  minPrice: number | null;
  maxPrice: number | null;
}

// Published category/group counts and price ranges in one grouped query,
// with the catalogue revision. Landing pages resolve slugs against this,
// and the sitemap derives its category URLs (and noindex threshold) from
// the same rows, so both always agree with what is published.
// Only completed public aggregates live in the isolate. The store rotates
// the token with each edit. Check D1 on every hit, including after rollback.
let lastTaxonomy: { token: string; revision: number; rows: TaxonomyRow[] } | undefined;

export async function shopTaxonomy(db: D1Database) {
  const previous = lastTaxonomy;
  // Keep state and aggregates in one snapshot. Drive the join from the single
  // state row so an unchanged catalogue skips the product scan entirely.
  const [state, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision,token FROM shop_state WHERE id=1'),
    db
      .prepare(
        `SELECT category, design_group AS grp, count(*) AS total,
              min(price) AS min_price, max(price) AS max_price
       FROM shop_state s CROSS JOIN shop_products p
       WHERE s.id=1 AND (s.token IS NOT ?1 OR s.revision IS NOT ?2) AND p.status='published'
       GROUP BY category, design_group`,
      )
      .bind(previous?.token ?? null, previous?.revision ?? null),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  const revision = Number(state.results[0].revision);
  if (previous && previous.token === state.results[0].token && previous.revision === revision)
    return { revision, rows: previous.rows };
  const rows = (
    items.results as {
      category: string;
      grp: string | null;
      total: number;
      min_price: number | null;
      max_price: number | null;
    }[]
  ).map((row): TaxonomyRow => ({
    category: row.category,
    group: row.grp,
    total: Number(row.total),
    minPrice: row.min_price === null ? null : Number(row.min_price),
    maxPrice: row.max_price === null ? null : Number(row.max_price),
  }));
  lastTaxonomy = { token: String(state.results[0].token), revision, rows };
  return { revision, rows };
}

// One page of published products for a category (and optional group),
// in catalogue order, with the revision the page was read at.
export async function categoryItems(
  db: D1Database,
  category: string,
  group: string | null,
  limit: number,
  offset: number,
) {
  const [state, items] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT revision FROM shop_state WHERE id=1'),
    db
      .prepare(
        `SELECT category,details FROM shop_products
         WHERE status='published' AND category=?1 AND (?2 IS NULL OR design_group=?2)
         ORDER BY position LIMIT ?3 OFFSET ?4`,
      )
      .bind(category, group, limit, offset),
  ]);
  if (!state.results.length) throw new Error('Shop catalogue is not initialised.');
  return {
    revision: Number(state.results[0].revision),
    products: (items.results as { category: string; details: string }[]).map(toProduct),
  };
}
