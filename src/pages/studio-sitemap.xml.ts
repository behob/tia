import type { APIRoute } from 'astro';
import { paths } from '../lib/studio/pages';
export const GET: APIRoute = ({ site }) =>
  new Response(
    '<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map((path) => '<url><loc>' + new URL(path, site).href + '</loc></url>').join('') +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
