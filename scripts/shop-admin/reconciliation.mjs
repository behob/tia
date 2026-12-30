import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';
const first = 'design-pebble-bathroom-vanity-01001',
  second = 'design-forest-powder-room-02001';
const category = '/shop/category/bathroom/';
export async function boardChecks(browser, base) {
  for (const value of [
    '',
    first + ',' + first,
    Array.from({ length: 13 }, (_, i) => 'sample-' + i).join(','),
    first + '&qty=3',
  ]) {
    assert.equal((await fetch(base + '/api/shop/catalogue?history=' + value)).status, 400);
  }
  for (const width of [320, 390, 1440]) {
    const c = await browser.newContext({
      viewport: { width, height: 850 },
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    await c.route('**/*', (r) =>
      r.request().method() === 'GET' &&
      r
        .request()
        .url()
        .startsWith(base + '/')
        ? r.continue()
        : r.abort(),
    );
    const p = await c.newPage(),
      other = await c.newPage();
    c.setDefaultTimeout(9000);
    const queries = [];
    try {
      p.on('request', (r) => {
        if (r.url().includes('catalogue?')) queries.push(new URL(r.url()).searchParams);
      });
      await p.goto(base + '/shop/p/' + first + '/');
      await p.goto(base + '/shop/p/' + second + '/');
      await p.locator('.product-description').scrollIntoViewIfNeeded();
      await p.locator('.recent a').first().waitFor();
      await other.goto(base + category);
      await other.locator('.collection-grid [data-save]').first().click();
      await p.waitForFunction(() => document.querySelector('#saved-total').textContent === '1');
      await p.locator('#open-recent').click();
      await p.locator('#board-items input').first().waitFor();
      assert.deepEqual(await p.locator('#board-items input').evaluateAll((els) => els.map((e) => e.value)), [
        second,
        first,
      ]);
      assert(!queries.some((q) => q.has('cards')));
      assert(queries.some((q) => q.has('history')));
      await other.locator('#open-recent').click();
      await other.locator('#clear-recent').click();
      await p.locator('#design-board').waitFor({ state: 'hidden' });
      assert(await p.locator('#open-recent').isHidden());
      assert(await p.locator('.recent').isHidden());
      assert(await p.locator('#open-board').evaluate((e) => document.activeElement === e));
      await p.goBack();
      await p.waitForFunction(() => document.querySelector('#saved-total').textContent === '1');
      await p.goto(base + '/shop/p/' + second + '/');
      await p.locator('.product-description').scrollIntoViewIfNeeded();
      await p.locator('.recent a').first().waitFor();
      const pending = Promise.withResolvers();
      await p.route('**/api/shop/catalogue?history=*', async (r) => {
        const response = await r.fetch();
        await pending.promise;
        await r.fulfill({ response });
      });
      const requested = p.waitForRequest('**/api/shop/catalogue?history=*');
      await p.locator('#open-recent').click();
      await requested;
      await other.locator('#open-recent').click();
      await other.locator('#clear-recent').click();
      await p.locator('#design-board').waitFor({ state: 'hidden' });
      const completed = p.waitForResponse('**/api/shop/catalogue?history=*');
      pending.resolve();
      await completed;
      assert(await p.locator('.recent').isHidden());
      assert(await p.locator('#open-recent').isHidden());
      assert(await p.locator('#design-board').isHidden());
      await p.goto(base + category);
      await p.locator('#open-board').click();
      const amount = p.locator('#board-items select').first();
      await amount.selectOption('5');
      await amount.focus();
      for (const n of [2, 1, 2]) {
        await other.locator('.collection-grid [data-save]').nth(1).click();
        await p.waitForFunction((n) => document.querySelectorAll('#board-items select').length === n, n);
        assert(await amount.evaluate((e) => document.activeElement === e && e.value === '5'));
      }
      await other.locator('.collection-grid [data-save]').first().click();
      await p.waitForFunction(() => document.querySelectorAll('#board-items select').length === 1);
      assert(await amount.evaluate((e) => document.activeElement === e && e.value === '1'));
      await p.keyboard.press('Tab');
      await p.keyboard.press('Shift+Tab');
      assert(await amount.evaluate((e) => document.activeElement === e));
      await other.locator('.collection-grid [data-save]').nth(1).click();
      await p.waitForFunction(() => document.activeElement.id === 'close-board');
      await p.keyboard.press('Escape');
    } finally {
      await c.close();
    }
  }
  const p = await readOnlyPage(browser, base);
  p.setDefaultTimeout(10000);
  let fault = 'price',
    items = 0;
  try {
    await p.route('**/api/shop/catalogue?*', async (r) => {
      const q = new URL(r.request().url()).searchParams;
      if (q.has('item')) items++;
      if (q.get('item') === first) {
        if (fault === 'withdrawn') return r.fulfill({ status: 404 });
        if (fault === 'offline') return r.fulfill({ status: 503 });
        const response = await r.fetch();
        const data = await response.json();
        data.products[0].price = 100;
        return r.fulfill({ response, json: data });
      }
      if (q.has('designs')) {
        const response = await r.fetch();
        const data = await response.json();
        if (fault === 'withdrawn') data.products[0] = null;
        if (fault === 'price') data.products[0].price = 100;
        if (fault === 'reversed') data.products.reverse();
        return r.fulfill({ response, json: data });
      }
      return r.fallback();
    });
    await p.goto(base + category + '#compare=' + first + ',' + second + '&qty=3,2');
    await p.locator('#comparison table').waitFor();
    const budget = p.locator('#board-budget');
    assert.match(await budget.innerText(), /29,300/);
    const before = items;
    for (const value of ['4', '5', '6']) await p.locator('#board-items select').first().selectOption(value);
    assert.equal(items, before);
    assert.match(await budget.innerText(), /29,600/);
    assert.match(decodeURIComponent(await p.locator('#board-chat').getAttribute('href')), /29,600/);
    await p.locator('#comparison-quote').click();
    await p.locator('#quote [data-send]:enabled').waitFor();
    assert.match(await p.locator('.quote-context').innerText(), /29,600/);
    await p.keyboard.press('Escape');
    await p.locator('#board-contact').click();
    await p.locator('#enquiry [data-lines] select').first().waitFor();
    await p.locator('#enquiry [data-send]:enabled').waitFor();
    assert.equal(await p.locator('#enquiry [name=quantities]').inputValue(), '6,2');
    await p.goto(base + category + '#compare=' + first + ',' + second + '&qty=3,2');
    await p.locator('#comparison table').waitFor();
    for (fault of ['reversed', 'withdrawn', 'conflict']) {
      await p.reload();
      await p.locator('#retry-comparison').waitFor();
      assert.equal(await budget.textContent(), '');
      for (const id of ['board-quote', 'comparison-quote', 'board-chat', 'board-contact', 'import-board'])
        assert(await p.locator('#' + id).isHidden());
      assert(await p.locator('#copy-board').isDisabled());
    }
    fault = 'offline';
    await p.locator('#retry-comparison').click();
    await p.locator('#comparison table').waitFor();
    assert.match(await p.locator('#comparison-status').textContent(), /specifications/);
    assert.match(await budget.innerText(), /49,850/);
    const delayed = Promise.withResolvers();
    await p.route('**/api/shop/catalogue?designs=*', async (route) => {
      const response = await route.fetch();
      await delayed.promise;
      await route.fulfill({ response });
    });
    const requested = p.waitForRequest('**/api/shop/catalogue?designs=*');
    await p.reload();
    await requested;
    await p.locator('#close-board').click();
    const complete = p.waitForResponse('**/api/shop/catalogue?designs=*');
    delayed.resolve();
    await complete;
    assert(await p.locator('#design-board').isHidden());
    assert((await p.locator('#comparison table').count()) === 0);
  } finally {
    await p.context().close();
  }
  console.log('History clearing, keyboard reconciliation and price checks passed.');
}
