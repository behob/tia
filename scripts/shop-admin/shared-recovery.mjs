import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';

export async function checkSharedRecovery(browser, base) {
  const page = await readOnlyPage(browser, base, { viewport: { width: 390, height: 844 } });
  try {
    await page.goto(base + '/shop/category/bathroom/');
    const hearts = page.locator('.collection-grid [data-save]');
    await hearts.nth(2).waitFor();
    const ids = await hearts.evaluateAll((nodes) => nodes.slice(0, 3).map((node) => node.dataset.save));
    assert.equal(new Set(ids).size, 3);
    await hearts.nth(2).click();
    const pair = ids.slice(0, 2).join(',');
    const link = base + '/shop/#compare=' + pair + '&qty=3,2';
    await page.goto(link);
    const comparison = page.locator('#comparison table');
    const request = page.locator('#comparison-quote');
    await comparison.waitFor();
    await request.click();
    assert.equal(await page.locator('#quote [name=designs]').inputValue(), pair);
    await page.keyboard.press('Escape');
    assert(await comparison.isVisible());
    assert(await request.evaluate((button) => document.activeElement === button));
    assert.deepEqual(await page.locator('#board-items select').evaluateAll((items) => items.map((el) => el.value)), [
      '3',
      '2',
    ]);
    await page.locator('#close-board').click();
    await page.waitForURL(base + '/shop/');
    await page.locator('.search-form input').fill('kitchen');
    const searchUrl = base + '/shop/?q=kitchen';
    await page.waitForURL(searchUrl);
    const checkClosed = async () => {
      await page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
      assert.equal(page.url(), searchUrl);
      assert(await page.locator('#design-board').isHidden());
    };
    await page.reload();
    await checkClosed();
    await page.goto(base + '/shop/category/bathroom/');
    await page.goBack();
    await checkClosed();
    await page.locator('#open-board').click();
    await page.locator('#board-items input').first().waitFor();
    assert.deepEqual(
      await page.locator('#board-items input:checked').evaluateAll((items) => items.map((el) => el.value)),
      [ids[2]],
    );
    await page.locator('#close-board').click();
    await page.goto(link);
    await comparison.waitFor();
    return { quoteReturn: true, reload: true, back: true, personalSelection: true, freshLink: true };
  } finally {
    await page.close();
  }
}
