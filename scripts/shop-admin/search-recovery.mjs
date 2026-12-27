import assert from 'node:assert/strict';

export async function checkSearchRecovery(browser, base, cards) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const designs = cards.products.filter((p) => p.id.startsWith('design-'));
  const products = [
    ['Walls', 'Walnut', 200],
    ['Walls', 'Walnut', 400],
    ['Walls', 'Marble', 200],
    ['Bedroom', 'Walnut', 200],
  ].map(([category, name, price], i) => ({ ...designs[i], category, name, price, material: '', finish: '' }));
  await page.route('**/api/shop/catalogue?cards=1', (r) => r.fulfill({ json: { ...cards, products } }));
  await page.clock.install();
  await page.goto(base + '/shop/?material=wood&category=Walls&min=100&max=300');
  await page.locator('.looks:visible').waitFor();
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000));
  // Deliver even aborted requests so that the client has to ignore stale results.
  await page.evaluate(() => {
    window.pending = [];
    window.recoveryBeacons = [];
    const original = window.fetch;
    window.fetch = (url, options) => {
      if (url !== '/api/design-search') return original(url, options);
      return new Promise((resolve) => window.pending.push({ resolve, signal: options.signal }));
    };
    navigator.sendBeacon = (url, data) => {
      if (url === '/api/conversion') window.recoveryBeacons.push(data.text().then(JSON.parse));
      return true;
    };
    document.querySelector('#alternatives').addEventListener('click', (e) => e.preventDefault());
  });
  const field = page.locator('.shop-grid input[type=search]');
  const submit = async (query) => {
    await field.fill(query);
    await field.press('Enter');
    await field.press('Enter');
  };
  const deliver = (ids) =>
    page.evaluate((ids) => {
      const request = window.pending.shift();
      request.resolve(Response.json({ hits: ids.map((id) => ({ id })) }));
      return request.signal.aborted;
    }, ids);
  const signals = async () =>
    (await page.evaluate(() => Promise.all(window.recoveryBeacons))).map((event) => {
      assert.deepEqual(event, { entry: '/shop', signal: event.signal });
      return event.signal;
    });
  const empty = ['search_empty', 'search_submitted_empty'];
  const ids = products.map((p) => p.id);
  await submit('missing design for walls');
  assert.deepEqual(await signals(), empty);
  assert.equal(await page.locator('#alternatives a').count(), 1);
  assert((await page.locator('#alternatives a').getAttribute('href')).endsWith('/' + ids[0] + '/'));
  assert.equal(await deliver(ids), false);
  await page.locator('.collection-grid [data-shop-id]').waitFor();
  assert.equal(await page.locator('.collection-grid [data-shop-id]').getAttribute('data-shop-id'), ids[0]);
  await field.press('Enter');
  const recovered = [...empty, 'search_recovered'];
  assert.deepEqual(await signals(), recovered);

  await submit('another unavailable design here');
  await submit('changed walnut no matches');
  assert.equal(await deliver(ids), true);
  assert.equal(await deliver([]), false);
  await page.locator('#alternatives a').first().press('Enter');
  await page.locator('#alternatives a').first().press('Enter');
  const opened = [...recovered, ...empty, ...empty, 'search_alternative'];
  assert.deepEqual(await signals(), opened);
  await submit('timeout unavailable design here');
  await page.clock.fastForward(10001);
  assert.equal(await deliver(ids), true);
  assert.deepEqual(await signals(), [...opened, ...empty]);
  await submit('filter changed before response');
  await page.selectOption('#look-material', 'stone');
  assert.equal(await deliver(ids), true);
  assert.equal(await page.locator('.collection-grid [data-shop-id]').count(), 0);
  assert.deepEqual(await signals(), [...opened, ...empty, ...empty]);
  await page.selectOption('#look-material', 'wood');
  await page.selectOption('#order', 'low');
  await submit('explicit walnut no matches');
  assert.equal(await page.evaluate(() => window.pending.length), 0);
  assert.deepEqual(await signals(), [...opened, ...empty, ...empty, ...empty]);
  await page.locator('#remove-filter').getByText('Remove Up to AED 300').press('Enter');
  const params = new URL(page.url()).searchParams;
  assert.equal(params.has('max'), false);
  assert.deepEqual(
    ['min', 'category', 'material', 'sort', 'q'].map((k) => params.get(k)),
    ['100', 'Walls', 'wood', 'low', 'explicit walnut no matches'],
  );
  assert.equal(await page.locator('#alternatives a').count(), 2);
  await page.close();
  console.log('Search recovery, stale responses, timeout, sort, constraints and privacy passed.');
}
