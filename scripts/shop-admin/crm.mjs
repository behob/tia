import assert from 'node:assert/strict';

export async function checkCrm(page, base, headers) {
  const api = base + '/admin/crm-api';
  const url = base + '/admin/crm/';
  assert.equal((await fetch(url)).status, 403);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const response = await page.goto(url);
  assert.equal(response.status(), 200);
  assert.match(response.headers()['cache-control'], /no-store/);
  await page.locator('#add').click();
  const form = page.locator('dialog form');
  await form.locator('[name=name]').fill('Sample Customer');
  await form.locator('[name=phone]').fill('+971 50 000 0000');
  await form.locator('[name=location]').fill('Sample location');
  await form.locator('[name=brief]').fill('Custom wall');
  await form.locator('[name=design]').fill('TIA-1');
  await form
    .locator('[type=file]')
    .setInputFiles({ name: 'example.png', mimeType: 'image/png', buffer: await page.locator('header').screenshot() });
  async function submit(button) {
    const request = page.waitForResponse((r) => r.url() === api);
    const loaded = page.waitForEvent('load');
    await button.click();
    assert.equal((await request).status(), 200);
    await loaded;
  }
  await submit(form.locator('[type=submit]'));
  const card = page.locator('article').filter({ hasText: 'Sample Customer' });
  assert.match(await card.innerText(), /Sample location/);
  const { reference, photos } = JSON.parse(await card.getAttribute('data-card'));
  const image = api + '?photo=' + JSON.parse(photos)[0];
  assert.equal((await fetch(image)).status, 403);
  for (const param of ['id', 'gallery'])
    assert.equal((await fetch(base + '/api/studio-image?' + param + '=' + JSON.parse(photos)[0])).status, 404);
  const privatePhoto = await fetch(image, { headers });
  assert.equal(privatePhoto.status, 200);
  assert.match(privatePhoto.headers.get('cache-control'), /no-store/);
  assert.equal(
    Buffer.from(await privatePhoto.arrayBuffer())
      .subarray(8, 12)
      .toString(),
    'WEBP',
  );
  await card.locator('button').click();
  await form.locator('[name=location]').fill('Updated location');
  await submit(form.locator('[type=submit]'));
  assert.match(await card.innerText(), /Updated location/);
  await card.dragTo(page.locator('[data-stage=contacted] h2'));
  await page.locator('[data-stage=contacted] article').filter({ hasText: 'Sample Customer' }).waitFor();
  await card.locator('select').selectOption('won');
  await page.locator('[data-stage=won] article').filter({ hasText: 'Sample Customer' }).waitFor();
  const body = new FormData();
  for (const [k, v] of Object.entries({ action: 'clear', reference, revision: '0', status: 'new' })) body.set(k, v);
  const post = (origin) => fetch(api, { method: 'POST', headers: { ...headers, origin, 'x-shop-admin': '1' }, body });
  assert.equal((await post('https://example.test')).status, 403);
  assert.equal((await post(base)).status, 409);
  assert.equal((await fetch(image, { headers })).status, 200);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await card.locator('select').inputValue(), 'won');
  await card.locator('button').click();
  assert.equal(await form.locator('[name=brief]').inputValue(), 'Custom wall');
  page.once('dialog', (dialog) => dialog.accept());
  await submit(form.locator('#clear'));
  assert.equal((await fetch(image, { headers })).status, 404);
  assert.equal(await card.count(), 0);
}
