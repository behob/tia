import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const distDir = join(process.cwd(), 'dist', 'client');
const expectedScriptRoutes = {
  '/assets/js/slider.js': ['/', '/spaces/apartments', '/spaces/villas', '/spaces/fit-out-custom-joinery'],
  '/assets/js/banner-process.js': ['/spaces/apartments', '/spaces/villas'],
  '/assets/js/carousels.js': [
    '/',
    '/pricing',
    '/about',
    ...readdirSync(join(distDir, 'spaces')).map((id) => '/spaces/' + id),
  ],
};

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

const failures = [];
const routes = existsSync(distDir)
  ? walkHtml(distDir)
      .map((file) => ({ file, route: routeFromHtml(file) }))
      .filter(({ route }) => !route.startsWith('/gallary-'))
  : [];

for (const { route, file } of routes) {
  if (!existsSync(file)) {
    failures.push(`${route}: missing built HTML`);
    continue;
  }

  const html = readFileSync(file, 'utf8');

  if (/\/assets\/js\/vendor\/(jquery|bootstrap-bundle|waypoints|odometer)/.test(html))
    failures.push(route + ': retired vendor script');
  if (['/privacy', '/shop', '/contact', '/search'].includes(route) && html.includes('/assets/js/')) {
    failures.push(route + ': unexpected legacy JavaScript');
  }
  for (const [script, allowedRoutes] of Object.entries(expectedScriptRoutes)) {
    const shouldLoad = allowedRoutes.includes(route);
    const doesLoad = html.includes(script);

    if (shouldLoad !== doesLoad) {
      failures.push(`${route}: ${script} expected ${shouldLoad ? 'present' : 'absent'}`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log('Script route audit passed.');
