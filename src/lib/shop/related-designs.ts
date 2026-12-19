import { toProduct } from './rows';
import { categoryItems, shopTaxonomy } from './public-rows';
import { categoryUrl } from './taxonomy';
import type { Product } from './catalogue';

export interface RelatedDesigns {
  label: string;
  href: string;
  products: Product[];
}

interface ArticleFields {
  recommendations?: 'auto' | 'manual' | 'off';
  picks?: string[];
  title: string;
  category: string;
  tags: string[];
  sections: { title: string }[];
}

// Lowercase alphanumeric tokens with a light plural stem, so "bedrooms"
// and "Bedroom" (or "designs"/"Design") meet in the middle.
const tokens = (value: string) =>
  value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((token) => (token.length > 3 && token.endsWith('s') ? token.slice(0, -1) : token));

// Suggest designs for a blog article by matching shop taxonomy names
// against the article's category, tags, title and section titles. A shop
// name only matches when every one of its tokens appears in the article,
// so generic posts (the current fifteen share one category and generic
// tags) get no block rather than an irrelevant one. Group matches beat
// category matches; ties go to the larger published collection.
export async function relatedDesignsForPost(db: D1Database, post: ArticleFields): Promise<RelatedDesigns | null> {
  if (post.recommendations === 'off') return null;
  if (post.recommendations === 'manual') {
    const { results } = await db
      .prepare(
        "SELECT category,details FROM json_each(?) j JOIN shop_products p ON p.id=j.value WHERE status='published' ORDER BY j.key LIMIT 4",
      )
      .bind(JSON.stringify(post.picks || []))
      .all<{ category: string; details: string }>();
    const products = results.map(toProduct);
    return products.length ? { label: 'Selected designs', href: '/shop/', products } : null;
  }
  const articleTokens = new Set(
    [post.category, post.title, ...post.tags, ...post.sections.map((section) => section.title)].flatMap(tokens),
  );
  const { rows } = await shopTaxonomy(db);
  let best: { category: string; group: string | null; label: string; total: number; score: number } | null = null;
  for (const row of rows) {
    const label = row.group ?? row.category;
    const nameTokens = tokens(label);
    if (!nameTokens.length || !nameTokens.every((token) => articleTokens.has(token))) continue;
    const score = row.group ? 2 : 1;
    if (
      !best ||
      score > best.score ||
      (score === best.score && row.total > best.total) ||
      (score === best.score && row.total === best.total && label.localeCompare(best.label) < 0)
    ) {
      best = { category: row.category, group: row.group, label, total: row.total, score };
    }
  }
  if (!best) return null;
  const { products } = await categoryItems(db, best.category, best.group, 4, 0);
  if (!products.length) return null;
  return { label: best.label, href: categoryUrl(best.category, best.group), products };
}
