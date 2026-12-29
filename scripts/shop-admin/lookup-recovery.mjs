import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';

export async function checkLookupRecovery(browser, base, cards) {
  const ids = cards.slice(0, 13).map((p) => p.id);
  const url = base + '/api/shop/catalogue?designs=';
  for (const invalid of [
    '',
    'X',
    ids[0] + ',' + ids[0],
    ids.join(','),
    ids[0] + '&qty=1',
    ids[0] + '&designs=' + ids[1],
  ]) {
    assert.equal((await fetch(url + invalid)).status, 400);
  }
  for (const n of [1, 3, 12]) {
    const wanted = ids.slice(0, n).reverse();
    const response = await fetch(url + wanted.join(','));
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const result = await response.json();
    assert.deepEqual(
      result.products.map((p) => p.id),
      wanted,
    );
    assert.deepEqual(Object.keys(result.products[0]).sort(), ['id', 'name', 'price']);
  }

  for (const quick of [false, true]) {
    const page = await readOnlyPage(browser, base, { viewport: { width: 390, height: 850 } });
    page.setDefaultTimeout(8000);
    try {
      await page.route('**/*.{webp,avif,woff2}', (route) => route.abort());
      await page.addInitScript(() =>
        Object.defineProperty(window, 'sessionStorage', {
          get() {
            throw new Error('Disabled');
          },
        }),
      );
      let attempts = 0;
      let release;
      const hold = new Promise((resolve) => {
        release = resolve;
      });
      await page.route('**/api/shop/catalogue?designs=*', async (route) => {
        attempts++;
        if (attempts === 1) return route.abort('timedout');
        if (attempts === 2) return route.fulfill({ status: 503 });
        if (attempts === 3) return route.fulfill({ json: { products: [{ id: 'wrong' }] } });
        await hold;
        await route.continue();
      });
      await page.goto(base + (quick ? '/shop/category/bathroom/' : '/contact/?designs=' + ids[0]));
      if (quick) await page.locator('.collection-grid [data-quick]').first().click();
      const form = page.locator(quick ? '#quote' : '#enquiry');
      const retry = form.locator('[data-retry]');
      const note = form.locator('textarea');
      const quantity = form.locator('[data-lines] select');
      await retry.waitFor();
      await note.fill('Private draft');
      for (let i = 0; i < 3; i++) {
        await retry.waitFor();
        assert(await form.locator('[type=submit]').isDisabled());
        assert(await form.locator('[data-remove]').isHidden());
        assert.equal(await form.locator(quick ? '[data-chat]' : '.chat-fallback').getAttribute('href'), null);
        await retry.press('Enter');
        assert.equal(await note.inputValue(), 'Private draft');
      }
      await quantity.selectOption('3');
      assert.equal(await note.inputValue(), '');
      await note.fill('Three units');
      release();
      await form.locator('[data-send]:enabled').waitFor();
      assert.equal(await form.locator('[name=quantities]').inputValue(), '3');
      assert.equal(await note.inputValue(), 'Three units');
      assert.equal(attempts, 4);
      await quantity.selectOption('1');
      assert.equal(await note.inputValue(), 'Private draft');
      if (quick) {
        await page.keyboard.press('Escape');
        const buttons = page.locator('.collection-grid [data-quick]');
        let finish;
        const delayed = new Promise((resolve) => {
          finish = resolve;
        });
        await page.route(
          '**/api/shop/catalogue?designs=*',
          async (route) => {
            await delayed;
            await route.fulfill({ json: { products: [null] } });
          },
          { times: 1 },
        );
        const pending = page.waitForRequest('**/api/shop/catalogue?designs=*');
        await buttons.first().click();
        const firstRequest = await pending;
        await page.keyboard.press('Escape');
        await buttons.nth(1).click();
        await form.locator('[data-send]:enabled').waitFor();
        const next = await form.locator('[name=designs]').inputValue();
        assert.notEqual(next, new URL(firstRequest.url()).searchParams.get('designs'));
        finish();
        await (await firstRequest.response()).finished();
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
        assert.equal(await form.locator('[name=designs]').inputValue(), next);
        assert(await form.locator('[data-send]').isEnabled());
        assert(await form.locator('[data-repair]').isHidden());
      }
    } finally {
      await page.context().close();
    }
  }
}
