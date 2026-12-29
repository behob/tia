import { selectionJourneys, runSelectionJourney } from './shop-admin/selection-release.mjs';
import { runStages } from './outcome-stages.mjs';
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

let browser, sample;
const photos = [];
const report = {
  imports: {},
  capturedAt,
  revision,
  base,
  photos,
  enquiries: { passed: 0 },
  canonicalPassed: 0,
  handoffs: 0,
};
const checks = {
  feeds: async () => {
    const owners = await checkFeeds(base);
    report.paths = [...owners.keys()].sort();
    const digest = createHash('sha256').update(report.paths.join('\n')).digest('hex');
    report.sameCoverage = digest === '5e1bf3fce6e8e5205775ed4a50e9cd724161bf99919474f44a9447dc8a9b1235';
    sample = report.paths.filter(
      (path) => !path.startsWith('/shop/p/') || path.endsWith('/design-pebble-bathroom-vanity-01001/'),
    );

    report.sampled = sample.length;
  },
  canonicals: async () => {
    if (!sample) return false;
    const titles = new Set();
    for (let i = 0; i < sample.length; i += 4) {
      const results = await Promise.allSettled(
        sample.slice(i, i + 4).map(async (path) => {
          const html = await get(path);
          assert(html.includes('rel="canonical" href="' + site + path + '"'), path);
          assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i, path);
          const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
          assert(title && !titles.has(title), 'Missing or duplicate title on ' + path);
          titles.add(title);
        }),
      );
      report.canonicalPassed += results.filter((r) => r.status === 'fulfilled').length;
    }

    assert.equal(report.canonicalPassed, sample.length);
  },
  browser: async () => {
    browser = await chromium.launch();
  },
  ...Object.fromEntries(
    [320, 390, 1440].flatMap((width) => [
      [
        'enquiries' + width,
        async () => {
          const { passed } = await checkEnquiryRelease(browser, base, [width]);
          assert.equal(passed, 1);
          report.enquiries.passed++;
        },
      ],
      ...Object.entries(selectionJourneys).map(([name, journey]) => [
        name + width,
        () => runSelectionJourney(browser, base, width, journey, report.imports),
      ]),
    ]),
  ),
  keyboard: () => checkHomeKeyboard(browser, base),
  shared: () => checkSharedRecovery(browser, base),
  discovery: async () => {
    const page = await readOnlyPage(browser, base);
    try {
      await checkVariants(page, base);
    } finally {
      await page.context().close();
    }
  },
  openings: () => checkOpenings(browser, base),
  photos: async () => {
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

    await page.context().close();
  },
  ...Object.fromEntries(
    discoveryQueries.map((q, i) => [
      'handoff' + (i + 1),
      async () => {
        const page = await readOnlyPage(browser, base, { viewport: { width: 390, height: 844 } });
        try {
          await page.goto(base + '/search/?' + new URLSearchParams({ q }));
          await page.locator('[data-search-designs]').press('Enter');
          await page.waitForURL('**/shop/?q=*');
          await page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
          assert.equal(await page.locator('.search-form input').inputValue(), q);
          const first = await page.locator('.collection-grid .shop-item:visible').first().getAttribute('data-shop-id');
          assert(first);
          if (q.toLowerCase().includes('pebble')) assert.equal(first, 'design-pebble-bathroom-vanity-01001');

          report.handoffs++;
        } finally {
          await page.context().close();
        }
      },
    ]),
  ),
  performance: async () => {
    const output = stem + '-performance.json';
    execFileSync(process.execPath, ['scripts/audit-performance.mjs', '--base-url=' + base, '--output=' + output], {
      stdio: 'pipe',
    });
    const { pages, methodology } = JSON.parse(readFileSync(output));

    report.methodology = methodology;
    report.performance = pages.map(({ route, medians }) => ({ route, ...medians }));
  },
};
try {
  const ok = await runStages(verifyRevision, checks, (stages) =>
    writeFileSync(stem + '.json', JSON.stringify({ ...report, stages }, null, 2) + '\n'),
  );
  if (!ok) process.exitCode = 1;
} finally {
  await browser?.close();
  console.log('Outcome report:', stem + '.json');
}
