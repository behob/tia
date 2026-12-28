import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { checkFeeds, checkOpenings } from './shop-admin/openings.mjs';
import { checkVariants, discoveryQueries } from './shop-admin/discovery.mjs';
import { readOnlyPage } from './read-only-page.mjs';
import { checkHomeKeyboard } from './home-keyboard.mjs';
import { checkSharedRecovery } from './shop-admin/shared-recovery.mjs';
import { checkEnquiryRelease } from './shop-admin/enquiry-release.mjs';
import { checkBathroomResults } from './filter-readiness.mjs';

const [revision, target] = process.argv.slice(2);
const staging = target === '--staging';
const localOrigin = staging ? undefined : target;
const site = 'https://tiadecors.com';
if (revision === 'local') assert.match(localOrigin, /^http:\/\/127\.0\.0\.1:\d+$/);
else {
  assert.match(revision ?? '', /^[a-f0-9]{40}$/, 'Supply the released SHA or local http://127.0.0.1:PORT');
  assert(!localOrigin);
}
const base = staging ? 'https://tia-staging.b2bijith.workers.dev' : localOrigin || site;
const capturedAt = new Date().toISOString();
const stem = '.astro/outcomes/' + (staging ? 'staging-' : '') + revision + '-' + capturedAt.replaceAll(':', '-');
mkdirSync('.astro/outcomes', { recursive: true });
async function get(path) {
  const response = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, 200, path);
  return response.text();
}
async function verifyRevision() {
  assert.equal((await get('/revision.txt?sha=' + revision)).trim(), revision, 'Worker changed or unexpected build');
}
await verifyRevision();
const owners = await checkFeeds(base);
const paths = [...owners.keys()].sort();
const digest = createHash('sha256').update(paths.join('\n')).digest('hex');
const sameCoverage = digest === '5e1bf3fce6e8e5205775ed4a50e9cd724161bf99919474f44a9447dc8a9b1235';
const sample = paths.filter(
  (path) => !path.startsWith('/shop/p/') || path.endsWith('/design-pebble-bathroom-vanity-01001/'),
);
const titles = new Set();
for (let i = 0; i < sample.length; i += 4) {
  await Promise.all(
    sample.slice(i, i + 4).map(async (path) => {
      const html = await get(path);
      assert(html.includes('rel="canonical" href="' + site + path + '"'), path);
      assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i, path);
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
      assert(title && !titles.has(title), 'Missing or duplicate title on ' + path);
      titles.add(title);
    }),
  );
}
console.log(paths.length, 'distinct URLs,', sample.length, 'canonical checks, same Phase 32 coverage:', sameCoverage);
const photos = [],
  searches = [];
const browser = await chromium.launch();
const journeys = {};
try {
  journeys.enquiries = await checkEnquiryRelease(browser, base);
  await checkHomeKeyboard(browser, base);
  journeys.homeKeyboard = true;
  journeys.sharedBoard = await checkSharedRecovery(browser, base);
  const discovery = await readOnlyPage(browser, base);
  journeys.discovery = await checkVariants(discovery, base);
  await discovery.close();
  console.log('Shared board, search equivalence and empty search recovery passed.');
  await verifyRevision();
  await checkOpenings(browser, base);
  const page = await readOnlyPage(browser, base);
  // Phase 32 top edges at 390 and 1440 CSS pixels.
  for (const [path, mobile, desktop] of [
    ['/shop/', 937, 1011],
    ['/shop/category/bathroom/', 1095, 912],
    ['/shop/category/walls/', 1042, 964],
    ['/shop/category/bedroom/', 1068, 964],
    ['/shop/?category=Bathroom', 624, 533],
  ]) {
    for (const [width, height, before] of [
      [390, 844, mobile],
      [1440, 900, desktop],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(base + path);
      if (path.includes('?')) await checkBathroomResults(page);
      if (path === '/shop/')
        await page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
      const metrics = await page
        .locator('.collection-grid .product-photo img')
        .first()
        .evaluate(async (img) => {
          await document.fonts.ready;
          await img.decode();
          const { top, bottom } = img.getBoundingClientRect();
          return {
            top: Math.round(top),
            visible: Math.floor(Math.min(innerHeight, bottom) - Math.max(0, top)),
            overflow: document.documentElement.scrollWidth - innerWidth,
          };
        });
      photos.push({ path, width, before, ...metrics });
      assert(metrics.visible >= 120 && metrics.overflow <= 0, width + path);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const q of discoveryQueries) {
    await page.goto(base + '/search/?' + new URLSearchParams({ q }));
    await page.locator('[data-search-designs]').press('Enter');
    await page.waitForURL('**/shop/?q=*');
    await page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
    assert.equal(await page.locator('.search-form input').inputValue(), q);
    const first = await page.locator('.collection-grid .shop-item:visible').first().getAttribute('data-shop-id');
    assert(first);
    if (q.toLowerCase().includes('pebble')) assert.equal(first, 'design-pebble-bathroom-vanity-01001');
    searches.push({ q, first, results: await page.locator('.top-grid-content [role=status]').innerText() });
  }
} finally {
  await browser.close();
}
const output = stem + '-performance.json';
execFileSync(process.execPath, ['scripts/audit-performance.mjs', '--base-url=' + base, '--output=' + output], {
  stdio: 'inherit',
});
const { pages, methodology } = JSON.parse(readFileSync(output));
await verifyRevision();
const report = {
  capturedAt,
  revision,
  base,
  paths,
  sameCoverage,
  sampled: sample.length,
  photos,
  searches,
  journeys,
  methodology,
  performance: pages.map(({ route, medians }) => ({ route, ...medians })),
};
writeFileSync(stem + '.json', JSON.stringify(report, null, 2) + '\n');
console.log('Outcome report:', stem + '.json');
if (!sameCoverage) console.warn('Compare the path list with the last release and reconcile editorial changes.');
