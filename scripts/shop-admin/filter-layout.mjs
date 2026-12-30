import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';

// Chromium mobile emulation can report zero shifts even when the results move.
export function observeResults() {
  const timing = (window.shopTiming = { top: [], shift: 0 });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) timing.shift += e.value;
  }).observe({ type: 'layout-shift', buffered: true });
  function measure() {
    const results = document.querySelector('.results');
    if (results?.offsetWidth) {
      const top = Math.round(results.getBoundingClientRect().top + scrollY);
      if (timing.top.at(-1) !== top) timing.top.push(top);
    }
    if (!performance.getEntriesByName('shop-filters-ready').length && performance.now() < 15000)
      requestAnimationFrame(measure);
  }
  requestAnimationFrame(measure);
}
export async function checkFilterLayout(browser, base, runs = 1) {
  const path = base + '/shop/?category=Bathroom';
  for (const [width, mobile = false] of [[320], [390], [850], [851], [1440], [390, true]]) {
    const samples = [];
    for (let run = 0; run < runs; run++) {
      const p = await readOnlyPage(browser, base, {
        viewport: { width, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      try {
        await p.addInitScript(observeResults);
        await p.route('**/api/shop/catalogue?cards=1', async (r) => {
          await new Promise((resolve) => setTimeout(resolve, 550));
          await r.fallback();
        });
        await p.goto(path);
        await p.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
        await p.waitForTimeout(150);
        const sample = await p.evaluate(() => window.shopTiming);
        assert(sample.top.length);
        samples.push(sample);
      } finally {
        await p.context().close();
      }
    }
    const median = samples.map((s) => s.shift).sort((a, b) => a - b)[Math.floor(runs / 2)];
    const drift = Math.max(...samples.map((s) => Math.max(...s.top) - Math.min(...s.top)));
    console.log('Shop layout', width, mobile, median.toFixed(3), drift, JSON.stringify(samples.map((s) => s.top)));
    assert(median <= 0.1 && drift <= 16, 'Unstable results at ' + width);
  }
}
