import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /coming-soon',
      'Disallow: /error-page',
      '',
      `Sitemap: ${new URL('/sitemap-index.xml', site)}`,
      `Sitemap: ${new URL('/studio-sitemap.xml', site)}`,
      `Sitemap: ${new URL('/blog-sitemap.xml', site)}`,
      `Sitemap: ${new URL('/shop-sitemap.xml', site)}`,
      '',
    ].join('\n'),
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    },
  );
