import type { APIRoute } from 'astro';
import { getBlogPosts, taxonomySlug } from '../data/blog';
import { getBlogPageCount, getBlogArchiveHref } from '../data/blogPagination';
export const prerender = false;
export const GET: APIRoute = async ({ site }) => {
  const posts = await getBlogPosts(false);
  const paths = posts.map((p) => p.href);
  for (let i = 1; i <= getBlogPageCount(posts.length); i++) paths.push(getBlogArchiveHref('grid', i));
  const terms = new Map<string, number>();
  for (const p of posts) {
    for (const path of new Set([
      '/blog/category/' + taxonomySlug(p.category) + '/',
      ...p.tags.map((t) => '/blog/tag/' + taxonomySlug(t) + '/'),
    ]))
      terms.set(path, (terms.get(path) ?? 0) + 1);
  }
  for (const [path, count] of terms)
    for (let n = 1; n <= getBlogPageCount(count); n++) paths.push(path + (n === 1 ? '' : n + '/'));
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map((path) => '<url><loc>' + new URL(path, site).href + '</loc></url>').join('') +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
};
