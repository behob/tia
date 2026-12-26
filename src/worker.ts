import astro from '@astrojs/cloudflare/entrypoints/server';
import type { Article } from './lib/blog/store';
import originals from './lib/blog/originals.json';

interface TeaserCover {
  image: string;
  width: number;
  height: number;
  src: string;
  srcset: string;
}

const coverSource = (src: string) => {
  const prefix = '/api/blog-media/';
  return src.startsWith(prefix) ? (originals as Record<string, string>)[src.slice(prefix.length)] : src;
};

// Keep Astro's compiled hero images and static page shells. Only the article teasers
// on Home and Spaces depend on editorial data.
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const path = new URL(request.url).pathname;
    if ((path !== '/' && !path.startsWith('/spaces/')) || request.method !== 'GET')
      return astro.fetch(request, env, ctx);
    const asset = new Request(request);
    asset.headers.delete('if-none-match');
    asset.headers.delete('if-modified-since');
    const response = await env.ASSETS.fetch(asset);
    if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;
    const { results } = await env.SHOP_DB.prepare(
      `SELECT slug,content FROM blog_posts WHERE status='published'
 AND published_on<=? ORDER BY published_on DESC,json_extract(content,'$.order'),slug LIMIT 4`,
    )
      .bind(new Date().toISOString().slice(0, 10))
      .all<{ slug: string; content: string }>()
      .catch(() => ({ results: [] }));
    const posts = results.map((r) => ({ ...(JSON.parse(r.content) as Article), slug: r.slug }));
    const root = '.blog-section .post-card';
    let i = -1,
      meta = 0;
    const rewrite = new HTMLRewriter().on(root, {
      element(el) {
        meta = 0;
        if (!posts[++i]) el.remove();
      },
    });
    function update(selector: string, callback: (el: Element, p: Article & { slug: string }) => void | Promise<void>) {
      rewrite.on(root + ' ' + selector, {
        element(el) {
          if (posts[i]) return callback(el, posts[i]);
        },
      });
    }
    update('.title a', (el, p) => {
      el.setAttribute('href', '/blog/' + p.slug + '/');
      el.setInnerContent(p.title);
    });
    let covers: Promise<TeaserCover[]> | undefined;
    update('.post-thumb img', async (el, p) => {
      // Match the exact source path, even when different folders share a filename.
      const compiled = el.getAttribute('data-cover');
      el.removeAttribute('data-cover');
      if (el.getAttribute('alt')) el.setAttribute('alt', p.title);
      const image = coverSource(p.image);
      if (compiled && compiled === image) return;
      if (image) {
        covers ??= env.ASSETS.fetch(new URL('/teaser-covers.json', request.url))
          .then((res) => (res.ok ? res.json<TeaserCover[]>() : []))
          .catch(() => []);
        const variant = (await covers).find(
          (v) =>
            v.image === image &&
            v.width === Number(el.getAttribute('width')) &&
            v.height === Number(el.getAttribute('height')),
        );
        if (variant?.srcset) {
          el.setAttribute('src', variant.src);
          el.setAttribute('srcset', variant.srcset);
          return;
        }
      }
      el.removeAttribute('srcset');
      el.removeAttribute('sizes');
      el.setAttribute('src', p.image);
    });
    update('.category', (el, p) => {
      el.setInnerContent(p.category);
    });
    update('.post-content p', (el, p) => {
      el.setInnerContent(p.excerpt);
    });
    update('.post-meta li', (el, p) => {
      if (meta++ === 0)
        el.setInnerContent(
          new Date(p.date + 'T00:00:00Z').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
          }),
        );
    });
    update('.post-meta li span', (el, p) => {
      el.setInnerContent(p.author);
    });
    const page = new Response(response.body, response);
    page.headers.delete('ETag');
    page.headers.delete('Last-Modified');
    page.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return rewrite.transform(page);
  },
};
