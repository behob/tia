import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';
import { createServer } from 'node:net';

const { privateKey, publicKey } = await generateKeyPair('RS256');
const token = await new SignJWT({ email: 'studio@example.test', type: 'app' })
  .setProtectedHeader({ alg: 'RS256' })
  .setSubject('editor')
  .setExpirationTime('10m')
  .setAudience('catalogue-test')
  .setIssuer('https://shop-test.cloudflareaccess.com')
  .sign(privateKey);
const headers = { 'Cf-Access-Jwt-Assertion': token };
const db = mkdtempSync(resolve('.astro/shop-test-'));
const cli = resolve('node_modules/wrangler/wrangler-dist/cli.js');
const common = {
  windowsHide: true,
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
};
const portFinder = createServer();
await new Promise((resolve) => portFinder.listen(0, '127.0.0.1', resolve));
const port = portFinder.address().port;
await new Promise((resolve) => portFinder.close(resolve));
const base = 'http://127.0.0.1:' + port;
let server, browser;
try {
  execFileSync(process.execPath, [cli, 'd1', 'migrations', 'apply', 'SHOP_DB', '--local', '--persist-to', db], {
    ...common,
    stdio: 'pipe',
  });
  server = spawn(
    process.execPath,
    [
      cli,
      'dev',
      '--local',
      '--port',
      String(port),
      '--persist-to',
      db,
      '--var',
      'SHOP_ACCESS_TEAM:shop-test',
      '--var',
      'SHOP_ACCESS_AUD:catalogue-test',
      '--var',
      'SHOP_TEST_PUBLIC_KEY:' + Buffer.from(await exportSPKI(publicKey)).toString('base64'),
    ],
    { ...common, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  server.stdout.resume();
  server.stderr.on('data', (chunk) => {
    const text = chunk.toString();
    if (/ERROR|Exception|Error:/.test(text))
      console.error(
        text
          .split('\n')
          .filter((l) => /ERROR|Exception|Error:/.test(l))
          .map((l) => l.slice(0, 170))
          .join('\n'),
      );
  });
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw Error('Worker exited ' + server.exitCode);
    if (await fetch(base + '/admin/').catch(() => false)) break;
    await delay(500);
  }
  assert.doesNotMatch(await (await fetch(base + '/sitemap-0.xml')).text(), /\/admin\//);
  const api = base + '/admin/api';
  const read = async () => (await fetch(api, { headers })).json();
  const publicShop = async () => (await fetch(base + '/api/shop/catalogue')).json();
  for (const path of ['/admin/', '/admin/api']) assert.equal((await fetch(base + path)).status, 403);
  assert.equal((await fetch(api, { headers: { 'Cf-Access-Jwt-Assertion': 'invalid' } })).status, 403);
  const post = (body, origin = base) =>
    fetch(api, {
      method: 'POST',
      headers: { ...headers, origin, 'x-shop-admin': '1', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  assert.equal((await post({}, 'https://example.test')).status, 403);
  assert.equal((await read()).products.length, 9);
  browser = await chromium.launch();
  const page = await browser.newPage({ extraHTTPHeaders: headers, viewport: { width: 1440, height: 1070 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('response', async (res) => {
    if (res.url() === api && !res.ok()) console.error('Admin API:', res.status(), (await res.json()).error);
  });
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 160));
  });
  const response = await page.goto(base + '/admin/');
  assert.equal(response.status(), 200);
  await page.waitForSelector('tbody tr');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: '.astro/shop-admin.png', fullPage: true });
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.screenshot({ path: '.astro/shop-add-product.png' });
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Media library' }).click();
  await page.waitForSelector('#results .gallery img');
  await page.evaluate(async () =>
    Promise.all([...document.querySelectorAll('#results .gallery img')].map((img) => img.decode())),
  );
  await page.screenshot({ path: '.astro/shop-library.png', fullPage: true });
  await page.getByRole('link', { name: 'Overview' }).click();
  await page.waitForSelector('tbody tr');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '.astro/shop-mobile.png', fullPage: true });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('#show-nav');
  await page.click('nav a[href="#categories"]');
  await page.click('#create');
  await page.fill('#category input', 'Lighting');
  await page.click('#category .primary');
  await page.locator('tbody').getByText('Lighting', { exact: true }).first().waitFor();
  assert.equal((await post({ revision: 0, change: { action: 'category', name: 'Old' } })).status, 409);
  await page.click('#show-nav');
  await page.click('nav a[href="#products"]');
  await page.click('#create');
  await page.fill('#product [name=name]', 'Studio pendant');
  await page.selectOption('#product [name=category]', 'Lighting');
  await page.fill('#product [name=price]', '700.25');
  await page.fill('#product [name=description]', 'Handmade pendant');
  await page.fill('#product [name=material]', 'Brass');
  await page.setInputFiles('#files', 'public/assets/img/shop/shop-2.webp');
  await page.waitForSelector('#chosen img');
  await page.click('#pick');
  await page.click('#options button:nth-child(2)');
  await page.click('#library .primary');
  await page
    .locator('#chosen img')
    .first()
    .evaluate((img) => img.decode());
  await page.screenshot({ path: '.astro/shop-editor.png' });
  await page.click('#product .primary');
  await page.waitForSelector('#editor', { state: 'hidden' });
  const draft = (await read()).products[0];
  assert.equal(draft.status, 'draft');
  assert.equal(draft.images.length, 2);
  assert.equal((await publicShop()).products.length, 9);
  assert.equal((await fetch(base + draft.images[0])).status, 404);
  const url = base + '/shop/p/' + draft.id + '/';
  assert.equal((await fetch(url)).status, 404);
  await page.reload();
  await page.click('[aria-label="Edit Studio pendant"]');
  await page.selectOption('#product [name=status]', 'published');
  await page.click('#product .primary');
  await page.waitForSelector('#editor', { state: 'hidden' });
  assert.equal((await publicShop()).products.length, 10);
  const image = await fetch(base + draft.images[0]);
  assert.equal(image.status, 200);
  const bytes = Buffer.from(await image.arrayBuffer());
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
  assert.equal(image.headers.get('content-type'), 'image/webp');
  const visitor = await browser.newPage();
  visitor.setDefaultTimeout(9000);
  visitor.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await visitor.goto(base + '/shop/');
  await visitor.getByText('Lighting', { exact: true }).first().waitFor();
  await visitor.getByRole('searchbox', { name: 'Search products' }).fill('pendant');
  assert.equal(await visitor.locator('[data-category]:visible').count(), 1);
  await visitor.locator('[data-category]:visible .title a').click();
  await visitor.waitForURL(url);
  await visitor.waitForSelector('#item-enquiry');
  assert.equal(await visitor.locator('#item-enquiry [name=topic]').inputValue(), draft.name);
  assert.equal(await visitor.locator('#shop-gallery img').count(), 1);
  assert(
    await visitor
      .locator('#information')
      .textContent()
      .then((t) => t.includes('Brass')),
  );
  await visitor.locator('.product-details-img img').evaluate((img) => img.decode());
  await visitor.screenshot({ path: '.astro/shop-live.png' });
  const revision = (await read()).revision;
  const change = (action, n = 0) => post({ revision: revision + n, change: action });
  assert.equal((await change({ action: 'removeCategory', name: 'Lighting' })).status, 400);
  assert.equal(
    (await change({ action: 'product', product: { ...draft, images: ['https://example.test/photo'] } })).status,
    400,
  );
  assert.equal((await change({ action: 'category', name: 'Seating', previous: 'Sofas' })).status, 200);
  const sofa = (await read()).products.find((p) => p.id === '1');
  assert.equal(sofa.category, 'Seating');
  assert.equal(
    (await change({ action: 'product', product: { ...sofa, name: 'Stone grey sofa', price: 540 } }, 1)).status,
    200,
  );
  await visitor.goto(base + '/shop/1/');
  await visitor.getByRole('heading', { name: 'Stone grey sofa', exact: true }).waitFor();
  assert.equal(await visitor.locator('#item-enquiry [name=topic]').inputValue(), 'Stone grey sofa');
  assert.equal(await visitor.locator('.product-inner .price').textContent(), 'AED 540');
  assert.equal((await change({ action: 'product', product: { ...sofa, status: 'draft' } }, 2)).status, 400);
  assert.equal((await change({ action: 'product', product: draft }, 2)).status, 200);
  assert.equal((await fetch(url)).status, 404);
  assert.equal((await change({ action: 'discard', id: draft.id }, 3)).status, 200);
  assert.equal((await change({ action: 'removeCategory', name: 'Lighting' }, 4)).status, 200);
  assert.deepEqual(errors, []);
  console.log(
    'Shop test passed: private access, stale writes, mobile navigation, categories, image upload, draft isolation, publication, search, details and enquiry.',
  );
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill();
    await Promise.race([new Promise((resolve) => server.once('exit', resolve)), delay(2000)]);
  }
  rmSync(db, { recursive: true, force: true, maxRetries: 5 });
}
