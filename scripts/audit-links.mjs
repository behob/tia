import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const distDir = join(process.cwd(), 'dist', 'client');
const failures = [];

function walkHtml(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      return walkHtml(fullPath);
    }

    return entry === 'index.html' ? [fullPath] : [];
  });
}

function routeFromHtml(file) {
  const relativePath = relative(distDir, file).split(sep).join('/');
  return relativePath === 'index.html' ? '/' : `/${relativePath.replace(/\/index\.html$/, '')}`;
}

function normalizeInternalPath(href) {
  const clean = href.split('#')[0].split('?')[0].replace(/\/$/, '');
  return clean || '/';
}

const htmlFiles = existsSync(distDir)
  ? walkHtml(distDir).filter((file) => !routeFromHtml(file).startsWith('/gallary-'))
  : [];
const routes = new Set(htmlFiles.map(routeFromHtml));
if (existsSync('src/pages/shop/directory.astro')) routes.add('/shop/directory');
// Shop category landing pages are server-rendered from D1, so they have
// no built HTML. Allow exactly the slug routes declared in the taxonomy
// map, plus derived slugs for the original furniture categories.
if (existsSync('src/pages/shop/category/[category].astro')) {
  const taxonomy = readFileSync('src/lib/shop/taxonomy.ts', 'utf8');
  const slugValues = (block) => [...block.matchAll(/:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
  const categoryBlock = taxonomy.split('export const SUBCATEGORY_SLUGS')[0];
  for (const slug of slugValues(categoryBlock)) routes.add('/shop/category/' + slug);
  // Subcategory routes: pair each group slug with its parent category slug
  // by walking the nested map in source order.
  const parentSlugs = {};
  for (const [, quoted, bare, slug] of categoryBlock.matchAll(/(?:'([^']+)'|(\w+)):\s*'([a-z0-9-]+)'/g))
    parentSlugs[quoted ?? bare] = slug;
  const subBlock = taxonomy.split('export const SUBCATEGORY_SLUGS')[1] ?? '';
  for (const [, quoted, bare, body] of subBlock.matchAll(/(?:'([^']+)'|(\w+)): \{([^}]*)\}/g)) {
    const parentSlug = parentSlugs[quoted ?? bare];
    if (!parentSlug) continue;
    for (const slug of slugValues(body)) routes.add('/shop/category/' + parentSlug + '/' + slug);
  }
  const slugify = (name) =>
    name
      .toLowerCase()
      .replace(/&/g, ' ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  for (const file of readdirSync('src/content/products')) {
    if (!file.endsWith('.json')) continue;
    const product = JSON.parse(readFileSync(join('src/content/products', file), 'utf8'));
    if (product.category) routes.add('/shop/category/' + slugify(product.category));
  }
}
const publicFiles = new Set();

function walkPublic(dir, base = dir) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      walkPublic(fullPath, base);
    } else {
      publicFiles.add(`/${relative(base, fullPath).split(sep).join('/')}`);
    }
  }
}

walkPublic(join(process.cwd(), 'public'));

for (const file of htmlFiles) {
  const route = routeFromHtml(file);
  const html = readFileSync(file, 'utf8');
  if (/support@example\.com|Spokane|0844560789|lorem ipsum|Modest, recently established|href="#"/i.test(html))
    failures.push(route + ': placeholder content or link');
  for (const [, href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"]*)"/g)) {
    const path = href.split(/[?#]/)[0];
    if (routes.has(path) && path !== '/') failures.push(route + ': use trailing slash for ' + href);
    if (href.endsWith('#enquiry') && !readFileSync(join(distDir, path, 'index.html'), 'utf8').includes('id="enquiry"'))
      failures.push(route + ': missing enquiry form for ' + href);
  }
  const matches = [
    ...html.matchAll(/\s(?:href|src|action)=(["'])(.*?)\1/g),
    ...html.matchAll(/\sdata-background(?:-mobile)?=(["'])(.*?)\1/g),
  ];

  for (const [, , rawValue] of matches) {
    if (!rawValue || rawValue.startsWith('#') || rawValue.startsWith('mailto:') || rawValue.startsWith('tel:')) {
      continue;
    }

    if (/^(https?:)?\/\//.test(rawValue)) {
      try {
        new URL(rawValue.startsWith('//') ? `https:${rawValue}` : rawValue);
      } catch {
        failures.push(`${route}: malformed external URL ${rawValue}`);
      }
      continue;
    }

    if (!rawValue.startsWith('/')) {
      continue;
    }

    if (
      rawValue.startsWith('/assets/') ||
      rawValue.startsWith('/_astro/') ||
      rawValue === '/favicon.svg' ||
      rawValue === '/favicon.ico'
    ) {
      const assetPath = rawValue.split('#')[0].split('?')[0];
      if (assetPath.startsWith('/assets/') && !publicFiles.has(assetPath)) {
        failures.push(`${route}: missing asset link ${rawValue}`);
      }
      continue;
    }

    if (route === '/shop' && rawValue === '/api/shop/catalogue?cards=1' && existsSync('src/pages/api/shop/[file].ts'))
      continue;
    if (rawValue === '/api/mail' || rawValue === '/manifest.webmanifest') {
      continue;
    }

    const targetRoute = normalizeInternalPath(rawValue);

    if (!routes.has(targetRoute)) {
      failures.push(`${route}: internal link points to missing route ${rawValue}`);
    }
  }
}

for (const [, location] of readFileSync(join(distDir, 'sitemap-0.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)) {
  const html = readFileSync(join(distDir, new URL(location).pathname, 'index.html'), 'utf8');
  if (
    html.includes('http-equiv="refresh"') ||
    html.includes('content="noindex') ||
    !html.includes('<link rel="canonical" href="' + location + '"')
  )
    failures.push(location + ': sitemap must list final indexable canonical pages');
}
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(`Link audit passed for ${routes.size} generated routes.`);
