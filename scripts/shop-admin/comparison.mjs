import assert from 'node:assert/strict';

export async function checkComparison(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true });
  page.setDefaultTimeout(8000);
  await page.route('**/api/demand', (route) => route.fulfill({ status: 204 }));
  await page.route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
  const panel = page.locator('#comparison');
  const compare = page.locator('#compare-board');
  const row = (label) => panel.locator('tbody').filter({ hasText: label }).locator('td');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 700 : width === 390 ? 844 : 900 });
    await page.goto(base + '/shop/category/bathroom/');
    if (width === 320) {
      for (let i = 0; i < 3; i++) await page.locator('.collection-grid [data-save]').nth(i).tap();
    }
    await page.locator('#open-board').tap();
    await compare.waitFor();
    assert.match(await page.locator('#board-count').innerText(), /3 of 3/);
    for (const button of [compare, page.locator('#board-quote')]) {
      assert(
        await button.evaluate((el) => {
          const board = el.closest('dialog');
          return board.scrollTop === 0 && el.getBoundingClientRect().bottom <= board.getBoundingClientRect().bottom;
        }),
      );
    }
    await compare.press('Enter');
    await panel.locator('table').waitFor();
    assert.equal(await panel.locator('thead th[scope=col]').count(), 3);
    assert.equal(await panel.locator('tbody th[scope=rowgroup]').count(), 4);
    assert.match(await panel.locator('.missing-specs').innerText(), /Material.*Finish.*Dimensions/);
    assert.doesNotMatch(await panel.locator('table').innerText(), /Ask the studio/);
    if (width < 400) {
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      assert(await panel.evaluate((el) => el.scrollLeft > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 1));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await compare.tap();
    await page.locator('#board-items input').last().uncheck();
    await page.locator('#board-items select').first().selectOption('3');
    await compare.tap();
    await row('Line estimate').first().waitFor();
    assert.deepEqual(await row('Line estimate').allTextContents(), ['AED 20,850', 'AED 14,500']);
    assert.match(await page.locator('#board-budget').innerText(), /35,350/);
    await compare.tap();
    await page.locator('#board-items input').last().check();
    await page.keyboard.press('Escape');
  }
  // Include an unpriced item and a free item. Only the latter contributes zero.
  const products = [null, 0].map((price, i) => ({
    id: String(i + 1),
    price,
    images: ['/favicon.svg'],
    name: 'Fixture ' + i,
    category: 'Fixture',
    material: i ? 'Oak' : '',
    finish: 'Matt',
    dimensions: '100 cm',
    scope: 'Supply',
  }));
  await page.route('**/api/shop/catalogue?*', (route) => {
    const id = new URL(route.request().url()).searchParams.get('item');
    return route.fulfill({ json: { revision: 1, products: products.filter((p) => !id || p.id === id) } });
  });
  await page.goto(base + '/shop/category/bedroom/#compare=1,2');
  await panel.locator('table').waitFor();
  assert.deepEqual(await row('Material').allTextContents(), ['Ask the studio', 'Oak']);
  assert.deepEqual(await row('Line estimate').allTextContents(), ['Price on request', 'AED 0']);
  assert.equal(await panel.locator('.missing-specs').count(), 0);
  assert.match(await page.locator('#board-budget').innerText(), /1 unpriced, excluded/);
  await page.close();
}
