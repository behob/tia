import assert from 'node:assert/strict';

export const discoveryQueries = [
  'pebble bathroom vanity',
  'TIA-design-pebble-bathroom-vanity-01001',
  'walnut',
  'vanity',
  'kitchen',
  'villa',
];

async function checkVariants(page, base) {
  const field = page.locator('.search-form input');
  const status = page.locator('.top-grid-content [role=status]');
  const ids = () =>
    page.locator('.collection-grid .shop-item:visible').evaluateAll((nodes) => nodes.map((n) => n.dataset.shopId));
  const ready = () => page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
  await page.goto(base + '/search/?q=' + encodeURIComponent('حمام vanity'));
  await page.locator('[data-search-designs]').press('Enter');
  await page.waitForURL('**/shop/?q=*');
  await ready();
  assert.equal(await field.inputValue(), 'حمام vanity');
  assert.match(await status.innerText(), /of 48 items/);
  for (const [canonical, variants] of [
    ['bathroom vanity', ['bathroom vanities', 'الحَمّام vanity']],
    ['wall panel', ['wall panels']],
    ['grey', ['gray']],
    ['kitchen', ['مطبخ', 'المطابخ']],
    ['bathroom', ['حمام', 'حمامات']],
    ['01001', ['TIA-01001', '٠١٠٠١']],
  ]) {
    await field.fill(canonical);
    const expected = await ids();
    const count = await status.innerText();
    assert(expected.length && !count.includes('1404'), canonical);
    for (const variant of variants) {
      await field.fill(variant);
      await field.press('Enter');
      assert.deepEqual(await ids(), expected, variant);
      assert.equal(await status.innerText(), count, variant);
    }
  }
  for (const q of ['!!!', '無効', 'غيرمعروف vanity']) {
    await field.fill(q);
    assert.deepEqual(await ids(), []);
    assert.equal(await status.innerText(), 'No designs match this search.');
    assert(!/filters/i.test(await page.locator('#drop-query').innerText()));
  }
  await field.fill('   ');
  assert.equal((await ids()).length, 12);
  await page.goto(base + '/shop/?category=Bathroom&sort=low&q=' + encodeURIComponent('حمام vanity'));
  await ready();
  const sorted = await ids();
  assert(sorted.length);
  await field.fill('bathroom vanities');
  assert.deepEqual(await ids(), sorted);
  await field.fill('مطبخ');
  assert.deepEqual(await ids(), []);
  assert.match(await status.innerText(), /clearing filters/);
  await page.locator('#drop-query').click();
  assert.equal(await page.locator('#order').inputValue(), 'low');
  assert.equal(new URL(page.url()).searchParams.get('category'), 'Bathroom');
}

export async function checkDiscovery(browser, base, sitemap) {
  const paths = [...sitemap.matchAll(/<loc>[^<]+(\/shop\/category\/[^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(paths.length, 54);
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.route('**/*', (route) =>
    route.request().resourceType() === 'document' ? route.continue() : route.abort(),
  );
  for (const path of paths) {
    await plain.goto(base + path);
    assert.equal(await plain.locator('h1').count(), 1, path);
    const cards = plain.locator('.collection-grid a.product-photo[href^="/shop/"]');
    assert((await cards.count()) > 0, path);
    const total = Number((await plain.locator('.meta').innerText()).match(/(\d+) designs/)[1]);
    assert.equal(await plain.locator('.pagination a[rel="next"][href$="?page=2"]').count(), Number(total > 24), path);
  }
  await plain.goto(base + '/search/?q=vanity');
  assert((await plain.locator('[data-search-item]').count()) > 1);
  await plain.close();

  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
  for (const width of [390, 1440, 320, 768]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const path of ['/shop/', ...['bathroom', 'walls', 'bedroom'].map((slug) => '/shop/category/' + slug + '/')]) {
      await page.goto(base + path);
      if (path === '/shop/')
        await page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
      const visible = await page
        .locator('.collection-grid .product-photo img')
        .first()
        .evaluate(async (img) => {
          await document.fonts.ready;
          await img.decode();
          const rect = img.getBoundingClientRect();
          return Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top);
        });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + path);
      if (width === 390 || width === 1440) assert(visible >= 120, width + path + ' visible px ' + visible);
    }
  }
  const input = page.locator('#site-query');
  const link = page.locator('[data-search-designs]');
  await page.goto(base + '/search/');
  await input.fill('   ');
  assert(await link.isHidden());
  await input.fill('  café & oak + #1  ');
  assert.equal(new URL(await link.getAttribute('href'), base).searchParams.get('q'), 'café & oak + #1');
  for (const q of [...discoveryQueries, 'zzzmissingdesign']) {
    await input.fill(q);
    await link.press('Enter');
    await page.waitForURL('**/shop/?q=*');
    await page.waitForFunction(() => performance.getEntriesByName('shop-filters-ready').length);
    assert.equal(await page.locator('.search-form input').inputValue(), q);
    const results = page.locator('.collection-grid .shop-item:visible');
    assert.equal((await results.count()) > 0, q !== 'zzzmissingdesign', q);
    if (q.toLowerCase().includes('pebble')) {
      assert.equal(await results.first().getAttribute('data-shop-id'), 'design-pebble-bathroom-vanity-01001');
    }
    await page.goBack();
    await page.waitForFunction((term) => document.querySelector('#site-query')?.value === term, q);
  }
  await checkVariants(page, base);
  await page.close();
}
