import { env } from 'cloudflare:workers';
import { articles } from '../lib/blog/store';
import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>['data'] & { slug: string; href: string; publishedDate: string };

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export async function getBlogPosts(snapshot = true): Promise<BlogPost[]> {
  const entries = snapshot
    ? await getCollection(
        'blog',
        ({ data }) => data.status === 'published' && data.date <= new Date().toISOString().slice(0, 10),
      )
    : (await articles(env.SHOP_DB)).map(({ slug, data }) => ({ id: slug, data }));
  return entries
    .map(({ id, data }) => ({
      ...data,
      slug: id,
      href: getBlogHref(id),
      publishedDate: data.date,
      date: dateFormatter.format(new Date(`${data.date}T00:00:00Z`)),
    }))
    .sort(
      (a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.order - b.order || a.slug.localeCompare(b.slug),
    );
}

export function getBlogHref(slug: string) {
  return `/blog/${slug}/`;
}

export function taxonomySlug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
