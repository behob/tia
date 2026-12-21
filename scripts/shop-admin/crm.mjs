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
  const changed = () => page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));
  assert.equal(await changed(), false);
  await form.locator('[name=name]').fill('Temporary edit');
  assert(await changed());
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.keyboard.press('Escape');
  assert.equal(await form.locator('[name=name]').inputValue(), 'Temporary edit');
  await form.locator('[name=name]').fill('');
  assert.equal(await changed(), false);
  await form.locator('[name=name]').fill('Sample Customer');
  await form.locator('[name=phone]').fill('+971 50 000 0000');
  await form.locator('[name=location]').fill('Sample location');
  await form.locator('[name=brief]').fill('Custom wall');
  await form.locator('[name=owner]').fill('Studio A');
  await form.locator('[name=review]').fill('2020-01-01');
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
  await page.selectOption('#owners', 'staff:Studio A');
  await page.selectOption('#reminders', 'review');
  assert(await card.isVisible());
  await card.locator('button.edit').click();
  page.once('dialog', (d) => d.accept());
  const exported = page.waitForResponse((res) => res.url() === api && res.request().method() === 'POST');
  await form.locator('#export-one').click();
  const download = await exported;
  assert.equal(download.status(), 200);
  assert.match(download.headers()['cache-control'], /no-store/);
  assert.match(download.headers()['content-disposition'], /attachment/);
  await form.locator('#cancel').click();
  await page.selectOption('#owners', '');
  await page.selectOption('#reminders', '');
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
  await page.route(api, (route) => route.abort(), { times: 1 });
  await form.locator('[type=submit]').click();
  await form.locator('#latest').waitFor();
  assert(await changed());
  assert.equal(await form.locator('[name=location]').inputValue(), 'Updated location');
  await submit(form.locator('[type=submit]'));
  assert.match(await card.innerText(), /Updated location/);
  const concurrent = await page.context().browser().newPage({ extraHTTPHeaders: headers });
  await concurrent.goto(url + '#' + reference);
  const draft = concurrent.locator('dialog[open] form');
  await draft.locator('[name=brief]').fill('Unsaved CRM edit');
  await card.dragTo(page.locator('[data-stage=contacted] h2'));
  await page.locator('[data-stage=contacted] article').filter({ hasText: 'Sample Customer' }).waitFor();
  const conflict = concurrent.waitForResponse(
    (response) => response.url() === api && response.request().method() === 'POST',
  );
  await draft.locator('[type=submit]').click();
  assert.equal((await conflict).status(), 409);
  await draft.locator('#latest').waitFor();
  assert.equal(await draft.locator('[name=brief]').inputValue(), 'Unsaved CRM edit');
  const fresh = await page.context().browser().newPage({ extraHTTPHeaders: headers });
  await fresh.goto(new URL(await draft.locator('#latest').getAttribute('href'), base).href);
  assert.equal(await fresh.locator('dialog[open] select').inputValue(), 'contacted');
  assert.equal(await fresh.locator('dialog [name=brief]').inputValue(), 'Custom wall');
  await fresh.close();
  concurrent.once('dialog', (dialog) => dialog.accept());
  await draft.locator('#cancel').click();
  await draft.waitFor({ state: 'hidden' });
  await concurrent.close();
  console.log('CRM discard, network failure and concurrent edit recovery passed.');
  const quote = base + '/admin/quote/?reference=' + reference;
  assert.equal((await fetch(quote)).status, 403);
  await card.locator('a[href*="/admin/quote/"]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const editor = page.locator('form');
  let warnings = 0;
  const onDialog = (dialog) => {
    warnings++;
    return dialog.accept();
  };
  page.on('dialog', onDialog);
  await editor.locator('[name=description]').fill('Panel');
  await editor.locator('[name=quantity]').fill('3');
  await editor.locator('[name=unit]').fill('50.05');
  await editor.locator('#add').click();
  assert.equal(await editor.locator('[name=description]').count(), 2);
  await editor.locator('[name=description]').last().fill('Assembly');
  await editor.locator('[name=unit]').last().fill('20');
  await editor.locator('[name=expires]').fill('2099-02-01');
  await editor.locator('[name=follow]').fill('2099-01-30');
  await editor.locator('[name=discount]').fill('200');
  const save = editor.locator('[type=submit]');
  const invalid = page.waitForResponse((r) => r.url() === api);
  await save.click();
  assert.equal((await invalid).status(), 400);
  assert.equal(await editor.locator('[name=description]').last().inputValue(), 'Assembly');
  await editor.locator('[name=discount]').fill('5.12');
  assert.match(await editor.locator('output').innerText(), /165\.03/);
  await page.route(api, (route) => route.fulfill({ status: 503 }), { times: 1 });
  await save.click();
  await editor.locator('#latest').waitFor();
  assert.match(await editor.locator('[role=status]').innerText(), /Save not confirmed/);
  assert.equal(await editor.locator('[name=discount]').inputValue(), '5.12');
  const stale = new FormData();
  for (const [k, v] of await editor.evaluate((f) => Array.from(new FormData(f)))) stale.append(k, v);
  await submit(save);
  assert.equal(
    (await fetch(api, { method: 'POST', headers: { ...headers, origin: base, 'x-shop-admin': '1' }, body: stale }))
      .status,
    409,
  );
  assert.match(await page.locator('h1').innerText(), /Rev 1/);
  const other = await page
    .context()
    .browser()
    .newPage({ extraHTTPHeaders: headers, viewport: { width: 1440, height: 960 } });
  await other.goto(quote);
  const dirty = () => other.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));
  assert.equal(await dirty(), false);
  await other.locator('#add').click();
  assert(await dirty());
  await other.locator('[data-remove]').last().click();
  assert.equal(await dirty(), false);
  await other.locator('[name=description]').first().fill('Unsaved alternative');
  assert(await dirty());
  const warning = other.waitForEvent('dialog');
  const leave = other.getByText('Latest', { exact: true }).click();
  const dialog = await warning;
  assert.equal(dialog.type(), 'beforeunload');
  await dialog.dismiss();
  await leave;
  await editor.locator('[name=quantity]').first().fill('4');
  await submit(save);
  page.off('dialog', onDialog);
  assert.equal(warnings, 0);
  await other.locator('[type=submit]').click();
  await other.locator('#latest').waitFor();
  assert(await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await other.setViewportSize({ width: 390, height: 844 });
  assert(await other.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert(await dirty());
  assert.equal(await other.locator('[name=description]').first().inputValue(), 'Unsaved alternative');
  assert.match(await other.locator('#print').innerText(), /revision 1/);
  await other.emulateMedia({ media: 'print' });
  assert.match(await other.locator('strong').innerText(), /165\.03/);
  assert.doesNotMatch(await other.locator('body').innerText(), /Unsaved alternative/);
  await other.emulateMedia({ media: 'screen' });
  const opened = other.waitForEvent('popup');
  await other.locator('#latest').click();
  const latest = await opened;
  assert.match(await latest.locator('h1').innerText(), /Rev(?:ision)? 2/);
  assert.equal(await latest.locator('[name=description]').first().inputValue(), 'Panel');
  await latest.close();
  await other.close();
  console.log('Quotation leave warning, failed save, two-tab conflict and saved print totals passed.');
  assert.match(await page.locator('strong').innerText(), /215\.08/);
  await page.goto(quote + '&version=1');
  assert.match(await page.locator('strong').innerText(), /165\.03/);
  await page.emulateMedia({ media: 'print' });
  assert.doesNotMatch(await page.locator('body').innerText(), /Sample Customer|CRM board|Save PDF/);
  assert((await page.pdf()).length > 1000);
  await page.emulateMedia({ media: 'screen' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(url);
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
