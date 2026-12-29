import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';
import { runStages } from '../outcome-stages.mjs';
import { selectionJourneys, runSelectionJourney } from './selection-release.mjs';

const key = 'tia-designs-v1';
const category = '/shop/category/bathroom/';
const members = (p) => p.evaluate((k) => (localStorage.getItem(k) || '').split(',').filter(Boolean), key);
const total = (p, n) => p.waitForFunction((n) => document.querySelector('#saved-total')?.textContent === String(n), n);
async function tabs(browser, base, width, products) {
  const ctx = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
  ctx.setDefaultTimeout(9000);
  try {
    const [a, b] = await Promise.all([ctx.newPage(), ctx.newPage()]);
    await Promise.all([a, b].map((p) => p.goto(base + category)));
    // Leave the document before it can acquire the lock, then complete the save in its successor.
    await b.evaluate(
      (k) =>
        new Promise((ready) => {
          navigator.locks.request(
            k,
            () =>
              new Promise((release) => {
                window.unlockBoard = release;
                ready();
              }),
          );
        }),
      key,
    );
    await a.locator('.collection-grid [data-save]').nth(3).click();
    await a.reload();
    await b.evaluate(() => window.unlockBoard());
    await total(a, 1);
    await a.locator('.collection-grid [data-save]').nth(3).click();
    await Promise.all([total(a, 0), total(b, 0)]);
    const save = (p, i) => p.locator('.collection-grid [data-save]').nth(i).click();
    await Promise.all([save(a, 0), save(b, 1)]);
    await Promise.all([total(a, 2), total(b, 2)]);
    const c = await ctx.newPage();
    await c.goto(base + category);
    await total(c, 2);
    await a.locator('#open-board').click();
    await a.locator('#board-items input').first().uncheck();
    await a.locator('#board-items select').last().selectOption('7');
    await b.reload();
    await b.locator('#open-board').click();
    await b.locator('#board-items input').first().waitFor();
    assert.equal(await b.locator('#board-items input:checked').count(), 2);
    assert.equal(await b.locator('#board-items select').last().inputValue(), '1');
    await b.locator('#close-board').click();
    await save(b, 2);
    await total(a, 3);
    assert.equal(await a.locator('#board-items input:checked').count(), 2);
    assert.equal(await a.locator('#board-items select').nth(1).inputValue(), '7');
    await a.locator('#close-board').click();
    await a.goto(base + '/contact/');
    await save(b, 0);
    await total(c, 2);
    await a.goBack();
    await total(a, 2);
    assert.equal(await a.locator('.collection-grid [data-save]').first().getAttribute('aria-pressed'), 'false');
    const ids = products.slice(0, 13).map((p) => p.id);
    await c.evaluate(([k, v]) => localStorage.setItem(k, v), [key, ids.slice(0, 11).join(',')]);
    await Promise.all([a, b].map((p, i) => p.goto(base + category + '#board=' + ids[11 + i] + '&qty=4')));
    await Promise.all([a, b].map((p) => p.locator('#import-board').click()));
    await Promise.all([total(a, 12), total(b, 12)]);
    await Promise.all([a, b].map((p) => p.waitForFunction(() => document.querySelector('#board-result')?.textContent)));
    const results = await Promise.all([a, b].map((p) => p.locator('#board-result').innerText()));
    assert.equal(results.filter((r) => /space|full/i.test(r)).length, 1);
    await c.reload();
    await total(c, 12);
    assert.deepEqual((await members(c)).slice(0, 11), ids.slice(0, 11));
    for (const p of [a, b]) assert.equal(await p.locator('#board-items select').inputValue(), '4');
  } finally {
    await ctx.close();
  }
}
async function recovery(browser, base, width) {
  const p = await readOnlyPage(browser, base, { viewport: { width, height: 850 } });
  p.setDefaultTimeout(10000);
  try {
    const ids = ['design-pebble-bathroom-vanity-01001', 'design-forest-powder-room-02001'];
    let items = 0;
    p.on('request', (r) => {
      if (r.url().includes('catalogue?item=')) items++;
    });
    await p.addInitScript(() => {
      const timeout = AbortSignal.timeout.bind(AbortSignal);
      AbortSignal.timeout = (ms) => timeout(ms === 15000 && sessionStorage.timeout ? 65 : ms);
    });
    for (const [i, failure] of ['offline', '503', 'malformed', 'timeout'].entries()) {
      console.log('Recovery', width, failure);
      const mode = i % 2 ? 'board' : 'compare';
      const link = base + category + '?keep=' + i + '#' + mode + '=' + ids + '&qty=3,2&other=yes';
      if (failure === 'timeout')
        await p.addInitScript(() => {
          sessionStorage.timeout = 'yes';
        });
      const pattern = '**/api/shop/catalogue?cards=1';
      await p.route(pattern, async (r) => {
        if (failure === 'offline') return r.abort('internetdisconnected');
        if (failure === '503') return r.fulfill({ status: 503 });
        if (failure === 'malformed') return r.fulfill({ json: { revision: 1, products: [{}] } });
        await new Promise((resolve) => setTimeout(resolve, 300));
        await r.abort().catch(() => {});
      });
      await p.goto(link);
      await p.locator('#board-retry').waitFor();
      assert(await p.locator('#copy-board').isDisabled());
      for (const id of ['board-quote', 'board-chat', 'board-contact', 'import-board'])
        assert(await p.locator('#' + id).isHidden());
      await p.unroute(pattern);
      await p.evaluate(() => {
        sessionStorage.timeout = '';
      });
      await p.locator('#board-retry').press('Enter');
      await p.locator('#board-items select').first().waitFor();
      assert.deepEqual(await p.locator('#board-items select').evaluateAll((nodes) => nodes.map((n) => n.value)), [
        '3',
        '2',
      ]);
      assert.equal(p.url(), link);
      if (mode === 'compare') {
        await p.locator('#comparison table').waitFor();
        const before = items;
        for (const qty of ['4', '5', '6']) await p.locator('#board-items select').first().selectOption(qty);
        assert.match(await p.locator('#board-budget').innerText(), /70,700/);
        assert.equal(
          await p.locator('#comparison tbody').filter({ hasText: 'Quantity' }).locator('td').first().innerText(),
          '6',
        );
        assert.equal(items, before);
      }
      await p.keyboard.press('Escape');
      await p.waitForURL('**/?keep=' + i + '#other=yes');
    }
  } finally {
    await p.context().close();
  }
}
export async function checkBoardChanges(browser, base, products) {
  for (const width of [320, 390, 1440]) {
    await tabs(browser, base, width, products);
    await recovery(browser, base, width);
  }
  const p = await readOnlyPage(browser, base);
  try {
    await p.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error();
        },
      }),
    );
    await p.goto(base + category);
    await p.locator('.collection-grid [data-save]').first().click();
    await total(p, 1);
    assert.match(await p.locator('#board-status').innerText(), /page only/);
  } finally {
    await p.context().close();
  }
  const recent = await readOnlyPage(browser, base);
  try {
    const one = 'design-pebble-bathroom-vanity-01001',
      two = 'design-forest-powder-room-02001';
    const queries = [];
    recent.on('request', (req) => {
      const u = new URL(req.url());
      if (u.pathname === '/api/shop/catalogue') queries.push(u.searchParams);
    });
    for (const id of [one, two]) await recent.goto(base + '/shop/p/' + id + '/');
    await recent.locator('.product-description').scrollIntoViewIfNeeded();
    await recent.locator('.recent a').first().waitFor({ timeout: 8000 });
    assert(queries.some((q) => q.get('recent') === one));
    assert(!queries.some((q) => q.has('cards')));
    await recent.locator('#open-recent').click();
    await recent.locator('#clear-recent').click();
    assert(await recent.locator('.recent').isHidden());
  } finally {
    await recent.context().close();
  }
  const trace = {};
  const faulty = {
    newPage: async () => {
      const page = await browser.newPage();
      await page.addInitScript(() =>
        document.addEventListener('DOMContentLoaded', () => {
          const link = document.querySelector('#board-url');
          if (link) Object.defineProperty(link, 'value', { get: () => 'private-fault', set: () => {} });
        }),
      );
      return page;
    },
  };
  const ok = await runStages(
    async () => true,
    {
      importBoard320: () => runSelectionJourney(faulty, base, 320, selectionJourneys.importBoard, trace),
      importBoard390: () => runSelectionJourney(browser, base, 390, selectionJourneys.importBoard, trace),
    },
    () => {},
  );
  assert(!ok);
  assert.equal(trace[320].last, 'saved');
  assert.equal(trace[320].failure, 'assertion');
  assert.equal(trace[390].last, 'complete');
  assert.doesNotMatch(JSON.stringify(trace), /private|design-|http/);
  console.log('Cross-tab saves, bounded imports, retry, comparison and diagnostic fault isolation passed.');
}
