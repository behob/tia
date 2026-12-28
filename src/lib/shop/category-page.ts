import type { shopTrace } from './availability';
import { landings, pathFor } from './landings';
import { ensureReady } from './store';
import { categoryItems, shopTaxonomy, type TaxonomyRow } from './public-rows';
import { PUBLIC_CACHE, notModified, shopEtag } from './http-cache';
import { MIN_INDEXABLE_DESIGNS, categorySlug, resolveCategory, resolveSubcategory, subcategorySlug } from './taxonomy';
import { categoryCopy, subcategoryIntro } from './category-copy';
import { priceLabel, productUrl, type Product } from './catalogue';

// Server-rendered landing pages show more cards than the interactive
// shop grid (12): visitors and crawlers get a fuller first page without
// JavaScript, while 24 lazy-loaded thumbnails stay light.
export const CATEGORY_PAGE_SIZE = 24;

export interface CategoryLink {
  name: string;
  href: string;
  total: number;
  current: boolean;
}

export interface CategoryPageData {
  category: string;
  group: string | null;
  heading: string;
  intro: string;
  title: string;
  description: string;
  canonicalPath: string;
  robots: string;
  total: number;
  rangeLabel: string | null;
  products: Product[];
  page: number;
  pages: number;
  prevPath: string | null;
  nextPath: string | null;
  subcategories: CategoryLink[];
  breadcrumb: { name: string; href: string }[];
  jsonLd: unknown[];
  etag: string;
}

const notFound = () => new Response('Category not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

function summarise(rows: TaxonomyRow[]) {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const prices = rows.flatMap((row) => [row.minPrice, row.maxPrice]).filter((v): v is number => v !== null);
  return {
    total,
    minPrice: prices.length ? Math.min(...prices) : null,
    maxPrice: prices.length ? Math.max(...prices) : null,
  };
}

// Loads one category or subcategory landing page. Returns a Response for
// 404/304/redirect outcomes so routes stay thin; drafts and unknown or
// empty taxonomy never produce an ETag or a 304.
export async function loadCategoryPage(
  trace: ReturnType<typeof shopTrace>,
  db: D1Database,
  request: Request,
  url: URL,
  site: URL | undefined,
  categoryParam: string | undefined,
  subcategoryParam?: string,
): Promise<CategoryPageData | Response> {
  trace.begin('initialize');
  await ensureReady(db);
  trace.begin('taxonomy');
  const { revision, rows } = await shopTaxonomy(db);
  const categories = [...new Set(rows.map((row) => row.category))];
  trace.begin('landings');
  const saved = await landings(db);
  const selected = saved.find((r) => r.path === url.pathname || r.aliases.includes(url.pathname));
  const parent = saved.find((r) => !r.collection && r.path === '/shop/category/' + categoryParam + '/');
  const category =
    selected?.category ?? parent?.category ?? (categoryParam ? resolveCategory(categoryParam, categories) : null);
  if (!category) return notFound();
  const categoryRows = rows.filter((row) => row.category === category);
  const groups = categoryRows.map((row) => row.group).filter((g): g is string => Boolean(g));
  const group =
    selected?.collection || (subcategoryParam ? resolveSubcategory(subcategoryParam, category, groups) : null);
  if (subcategoryParam && !group) return notFound();

  const scoped = group ? categoryRows.filter((row) => row.group === group) : categoryRows;
  const { total, minPrice, maxPrice } = summarise(scoped);
  if (!total) return notFound();

  const pages = Math.max(1, Math.ceil(total / CATEGORY_PAGE_SIZE));
  const rawPage = url.searchParams.get('page');
  if (rawPage !== null && !/^\d+$/.test(rawPage)) return notFound();
  const page = rawPage === null ? 1 : Number(rawPage);
  const basePath = pathFor(saved, category, group);
  const meta = saved.find((r) => r.path === basePath);
  if (basePath !== url.pathname)
    return new Response(null, {
      status: 301,
      headers: { Location: basePath + url.search, 'Cache-Control': 'no-store' },
    });
  if (page === 1 && rawPage !== null) {
    return new Response(null, { status: 301, headers: { Location: basePath, 'Cache-Control': 'no-store' } });
  }
  if (page < 1 || page > pages) return notFound();
  const canonicalPath = page > 1 ? basePath + '?page=' + page : basePath;
  const pagePath = (n: number) => (n > 1 ? basePath + '?page=' + n : basePath);

  const variant = 'cat-' + categorySlug(category) + (group ? '-' + subcategorySlug(category, group) : '') + '-p' + page;
  const etag = shopEtag(variant, revision);
  if (request.headers.has('if-none-match')) {
    const cached = notModified(request, etag);
    if (cached) return cached;
  }

  trace.begin('items');
  const { products, revision: itemsRevision } = await categoryItems(
    db,
    category,
    group,
    CATEGORY_PAGE_SIZE,
    (page - 1) * CATEGORY_PAGE_SIZE,
  );
  if (!products.length) return notFound();

  const copy = categoryCopy(category);
  const heading = group ? group + ' designs in Dubai' : copy.heading;
  const intro = group ? subcategoryIntro(category, group) : copy.intro;
  const rangeLabel =
    minPrice !== null && maxPrice !== null
      ? minPrice === maxPrice
        ? 'Indicative estimates from ' + priceLabel(minPrice, true).replace('Est. ', '')
        : 'Indicative estimates ' +
          priceLabel(minPrice, true).replace('Est. ', '') +
          ' – ' +
          priceLabel(maxPrice, true).replace('Est. ', '')
      : null;
  const title = meta?.title
    ? meta.title + (page > 1 ? ' – page ' + page : '')
    : (group === category ? group + ' collection' : (group ?? category) + ' designs') +
      ' in Dubai' +
      (page > 1 ? ' – page ' + page : '') +
      ' | TIA Interior';
  const summary =
    meta?.description ||
    'Browse ' +
      total +
      ' ' +
      (group ?? category).toLowerCase() +
      ' designs in Dubai with indicative AED supply-and-installation estimates. ' +
      (rangeLabel ? rangeLabel + '. ' : '') +
      'Enquire for a tailored quote.';
  const description = page > 1 ? 'Page ' + page + ' of ' + pages + '. ' + summary : summary;
  // A subcategory that is the category's only group and covers every
  // design (Corner, Dining Room, Before vs After) duplicates the
  // category page, so it stays out of the index and the sitemap.
  const duplicateOfCategory = Boolean(group) && groups.length === 1 && total === summarise(categoryRows).total;
  const indexable = total >= MIN_INDEXABLE_DESIGNS && !duplicateOfCategory;

  const subcategories: CategoryLink[] = categoryRows
    .filter((row) => row.group)
    .map((row) => ({
      name: row.group!,
      href: pathFor(saved, category, row.group),
      total: row.total,
      current: row.group === group,
    }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const breadcrumb = [
    { name: 'Home', href: '/' },
    { name: 'Designs', href: '/shop/' },
    { name: category, href: pathFor(saved, category) },
    ...(group ? [{ name: group, href: basePath }] : []),
  ];
  const absolute = (path: string) => new URL(path, site ?? 'https://tiadecors.com').href;
  // BreadcrumbList is emitted by Layout from the breadcrumb prop; the
  // loader only adds the ItemList of designs on this page.
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: heading,
      numberOfItems: total,
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: (page - 1) * CATEGORY_PAGE_SIZE + index + 1,
        name: product.name,
        url: absolute(productUrl(product.id)),
      })),
    },
  ];

  return {
    category,
    group,
    heading,
    intro,
    title,
    description,
    canonicalPath,
    robots: indexable ? 'index, follow' : 'noindex, follow',
    total,
    rangeLabel,
    products,
    page,
    pages,
    prevPath: page > 1 ? pagePath(page - 1) : null,
    nextPath: page < pages ? pagePath(page + 1) : null,
    subcategories,
    breadcrumb,
    jsonLd,
    // The items query is the freshest read; its revision is the ETag the
    // response carries. A catalogue save between the two queries simply
    // makes the next revalidation miss once and return 200.
    etag: shopEtag(variant, itemsRevision),
  };
}

export { PUBLIC_CACHE };
