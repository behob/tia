import { observeResults } from './shop-admin/filter-layout.mjs';
import { checkBathroomResults } from './filter-readiness.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';
import { readOnlyPage } from './read-only-page.mjs';

const getArgument = (name, fallback) => {
  const prefix = `--${name}=`;
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length) ?? fallback;
};

const baseUrl = new URL(getArgument('base-url', 'https://tiadecors.com'));
const runs = Number.parseInt(getArgument('runs', '3'), 10);
const outputPath = getArgument('output', '.astro/performance-baseline.json');
const routes = [
  '/',
  '/blog/transforming-spaces-into-dream-dwellings/',
  '/contact',
  '/shop/?category=Bathroom',
  '/shop/p/design-pebble-bathroom-vanity-01001/',
  '/portfolio/luxury-skyline-residential/',
];

if (!Number.isInteger(runs) || runs < 1 || runs > 10) {
  throw new Error('--runs must be an integer from 1 to 10.');
}

const round = (value, digits = 0) => Number(value.toFixed(digits));
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
};

const browser = await chromium.launch();
const pages = [];
const failures = [];

try {
  for (const route of routes) {
    const samples = [];

    for (let run = 1; run <= runs; run += 1) {
      const page = await readOnlyPage(browser, baseUrl, {
        reducedMotion: 'no-preference',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      });
      const context = page.context();
      page.setDefaultTimeout(45000);
      // Separate edge-injected warnings from application code without recording query strings.
      const deprecations = new Set();
      const session = await context.newCDPSession(page);
      // Use the same Inspector deprecation issues that Lighthouse scores.
      session.on('Audits.issueAdded', ({ issue }) => {
        const warning = issue.details.deprecationIssueDetails;
        if (!warning) return;
        const url = warning.sourceCodeLocation?.url;
        const path = url && URL.canParse(url) ? new URL(url).pathname : 'unknown';
        const source = path.startsWith('/cdn-cgi/challenge-platform/') ? 'Cloudflare challenge platform' : path;
        deprecations.add(source + ' (' + warning.type + ')');
      });
      await session.send('Audits.enable');
      await page.addInitScript(() => {
        window.__performanceAudit = { cls: 0, lcp: 0, longTasks: [] };

        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            window.__performanceAudit.lcp = entry.startTime;
            window.__performanceAudit.target = entry.url ? new URL(entry.url).pathname : entry.element?.tagName;
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });

        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.__performanceAudit.cls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });

        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            window.__performanceAudit.longTasks.push({ duration: entry.duration, startTime: entry.startTime });
          }
        }).observe({ type: 'longtask', buffered: true });
      });

      const url = new URL(route, baseUrl).href;
      const filtered = route === '/shop/?category=Bathroom';
      if (filtered) await page.addInitScript(observeResults);
      const response = await page.goto(url, { waitUntil: 'load' });
      if (!response?.ok()) throw new Error(`${route} returned ${response?.status()}`);
      await page.waitForTimeout(2500);

      if (filtered) {
        try {
          await checkBathroomResults(page);
        } catch (error) {
          failures.push({ route, run, reason: error.message });
        }
      }
      const sample = await page.evaluate(() => {
        const navigation = performance.getEntriesByType('navigation')[0];
        const fcp =
          performance.getEntriesByType('paint').find((entry) => entry.name === 'first-contentful-paint')?.startTime ??
          0;
        const resources = performance.getEntriesByType('resource').map((entry) => ({
          bytes: entry.transferSize || entry.encodedBodySize || 0,
          duration: entry.duration,
          initiatorType: entry.initiatorType,
          url: entry.name,
        }));
        const audit = window.__performanceAudit;

        return {
          cls: audit.cls,
          resultsTop: window.shopTiming?.top,
          domContentLoadedMs: navigation.domContentLoadedEventEnd,
          fcpMs: fcp,
          lcpMs: audit.lcp,
          target: audit.target,
          filtersReadyMs: performance.getEntriesByName('shop-filters-ready')[0]?.startTime,
          slowest: resources.reduce((a, b) => (a.duration > b.duration ? a : b), { duration: 0, url: location.href }),
          loadMs: navigation.loadEventEnd,
          longTaskBlockingTimeMs: audit.longTasks.reduce((total, entry) => total + Math.max(0, entry.duration - 50), 0),
          resourceBytes: resources.reduce((total, entry) => total + entry.bytes, 0),
          resourceCount: resources.length,
          topResources: resources.sort((a, b) => b.bytes - a.bytes).slice(0, 8),
          ttfbMs: navigation.responseStart,
        };
      });

      samples.push({ ...sample, deprecations: [...deprecations], run, status: response?.status() ?? null });
      await context.close();
    }

    const metricNames = [
      ...(samples.every((sample) => Number.isFinite(sample.filtersReadyMs)) ? ['filtersReadyMs'] : []),
      'ttfbMs',
      'fcpMs',
      'lcpMs',
      'cls',
      'longTaskBlockingTimeMs',
      'domContentLoadedMs',
      'loadMs',
      'resourceBytes',
      'resourceCount',
    ];
    const medians = Object.fromEntries(
      metricNames.map((name) => [name, round(median(samples.map((sample) => sample[name])), name === 'cls' ? 3 : 0)]),
    );
    const representative = samples.reduce((closest, sample) =>
      Math.abs(sample.lcpMs - medians.lcpMs) < Math.abs(closest.lcpMs - medians.lcpMs) ? sample : closest,
    );

    pages.push({
      route,
      url: new URL(route, baseUrl).href,
      medians,
      lcpTarget: representative.target,
      slowestResource: {
        path: new URL(representative.slowest.url).pathname,
        ms: round(representative.slowest.duration),
      },
      representativeTopResources: representative.topResources.map((resource) => ({
        ...resource,
        bytes: round(resource.bytes),
        duration: round(resource.duration),
        url: new URL(resource.url).pathname,
      })),
      samples: samples.map(({ topResources: _topResources, ...sample }) => ({
        ...sample,
        cls: round(sample.cls, 3),
        domContentLoadedMs: round(sample.domContentLoadedMs),
        fcpMs: round(sample.fcpMs),
        lcpMs: round(sample.lcpMs),
        loadMs: round(sample.loadMs),
        longTaskBlockingTimeMs: round(sample.longTaskBlockingTimeMs),
        resourceBytes: round(sample.resourceBytes),
        ttfbMs: round(sample.ttfbMs),
      })),
    });
  }
} finally {
  await browser.close();
}

const report = {
  capturedAt: new Date().toISOString(),
  methodology: {
    browser: 'Playwright bundled Chromium',
    cache: 'fresh browser context per run',
    requests: 'same-origin GET only, service workers blocked',
    cpuThrottling: 'none',
    fieldData: false,
    networkThrottling: 'none',
    runs,
    viewport: '390x844 at device scale factor 1, mobile/touch emulation',
  },
  pages,
  failures,
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);

for (const page of pages) {
  const metrics = page.medians;
  if (metrics.filtersReadyMs != null) console.log(page.route, 'filters ready (ms)', metrics.filtersReadyMs);
  const sources = new Set(page.samples.flatMap((sample) => sample.deprecations));
  if (sources.size) console.warn(page.route, 'deprecated API sources', [...sources]);
  console.log(
    `${page.route} — LCP ${metrics.lcpMs}ms, CLS ${metrics.cls}, blocking ${metrics.longTaskBlockingTimeMs}ms, ` +
      `${metrics.resourceCount} resources / ${(metrics.resourceBytes / 1024).toFixed(0)} KiB`,
  );
}
console.log(`Performance baseline written to ${outputPath}`);
if (failures.length) {
  console.error(failures);
  process.exitCode = 1;
}
