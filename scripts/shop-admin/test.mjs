import { boardChecks } from './reconciliation.mjs';
import { checkFilterLayout } from './filter-layout.mjs';
import { checkBoardChanges } from './board-changes.mjs';
import { checkLookupRecovery } from './lookup-recovery.mjs';
import { checkPageStructure } from './page-structure.mjs';
import { selectionJourneys, runSelectionJourney, checkSelectionLimits } from './selection-release.mjs';
import { checkBathroomResults } from '../filter-readiness.mjs';
import { checkDiscovery } from './discovery.mjs';
import { checkSharedRecovery } from './shared-recovery.mjs';
import { checkQuoteSelection } from './quote-selection.mjs';
import { checkEnquiryRelease } from './enquiry-release.mjs';
import { checkEnquiryLines } from './enquiry-lines.mjs';
import { checkComparison } from './comparison.mjs';
import { checkPortfolioLabels } from './portfolio-labels.mjs';
import { checkFeeds, checkOpenings } from './openings.mjs';
import { checkCrm } from './crm.mjs';
import { checkStudio } from './studio.mjs';
import { checkBlog } from './blog.mjs';
import { checkSearchRecovery } from './search-recovery.mjs';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { generateKeyPair, exportSPKI, SignJWT } from 'jose';
import { createServer } from 'node:net';
import { seedMedia } from './media-fixture.mjs';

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
  const leadId = 'aaaa0000-aaaa-4000-8000-000000000000';
  const missingId = crypto.randomUUID();
  execFileSync(
    process.execPath,
    [
      cli,
      'd1',
      'execute',
      'SHOP_DB',
      '--local',
      '--persist-to',
      db,
      '--command',
      `INSERT INTO enquiries(reference,received,designs) VALUES('${leadId}',date('now','+4 hours','-90 days'),'[]');
    INSERT INTO entry_counts VALUES
      (date('now','+4 hours','-1 day'),'/shop','search_submitted_empty',4),
      (date('now','+4 hours','-1 day'),'/shop','search_recovered',2),
      (date('now','+4 hours','-1 day'),'/shop','search_alternative',2),
      (date('now','+4 hours','-1 day'),'/spaces/villas','visit',7),
      (date('now','+4 hours','-31 days'),'/spaces/*','visit',3);
       INSERT INTO accepted_forms(reference,received) VALUES('${leadId}',date('now')),('${missingId}','2024-01-02');
      UPDATE enquiries SET studio_path='/services/residential-interior-design/' WHERE reference='${leadId}';
      INSERT INTO enquiries(reference,received,designs,status,follow_up) VALUES
      ('closed-case',date('now','+4 hours','-30 days'),'[]','closed','2020-01-01'),
      ('won-case',date('now','+4 hours'),'[]','won','2020-01-01'),
      ('today-case',date('now','+4 hours'),'[]','new',date('now','+4 hours')),
      ('future-case',date('now','+4 hours','-90 days'),'[]','new','2099-01-01');
      INSERT INTO design_demand(day,event,category,product,count) VALUES(date('now','+4 hours'),'sent','Walls','design-test',1);
      WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<26)
      INSERT INTO enquiries(reference,received,designs,follow_up)
      SELECT 'late-'||n,date('now','+4 hours','-90 days'),'[]',date('now','+4 hours','-1 day') FROM seq`,
    ],
    { ...common, stdio: 'pipe' },
  );
  const mediaKeys = await seedMedia(db);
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
  for (const path of ['/services', '/services/']) {
    const alias = await fetch(base + path, { redirect: 'manual' });
    assert.equal(alias.status, 301, path);
    assert.equal(new URL(alias.headers.get('location'), base).pathname, '/service/');
  }
  const publicShop = async () => (await fetch(base + '/api/shop/catalogue')).json();
  const conditional = (path, etag, method = 'GET') =>
    fetch(base + path, { method, headers: { 'if-none-match': etag } });
  for (const path of ['/admin/', '/admin/api']) assert.equal((await fetch(base + path)).status, 403);
  assert.equal((await fetch(api, { headers: { 'Cf-Access-Jwt-Assertion': 'invalid' } })).status, 403);
  const post = (body, origin = base) =>
    fetch(api, {
      method: 'POST',
      headers: { ...headers, origin, 'x-shop-admin': '1', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  assert.equal((await post({}, 'https://example.test')).status, 403);
  const initial = await read();
  await checkFeeds(base);
  const total = initial.products.length;
  for (const path of [
    '/shop/',
    '/shop/directory/',
    '/shop/category/bathroom/',
  ]) {
    const html = await (await fetch(base + path)).text();
    const mobile = html.match(/data-background-mobile="([^"]+)"/)?.[1];
    assert(mobile?.startsWith('/_astro/page-header-bg.'), path + ' uses the static crop');
    assert.equal(html.split('href="' + mobile + '"').length, 2, path + ' preloads only once');
    assert((await (await fetch(base + mobile)).arrayBuffer()).byteLength < 25000);
  }
  const view = async (query) => (await fetch(api + '?view=' + query, { headers })).json();
  const overview = await view('overview');
  assert.equal(overview.total, total);
  assert.equal(overview.products.length, 5);
  assert.equal(overview.media.length, 0);
  assert.deepEqual((await view('products&offset=50')).products, initial.products.slice(50, 100));
  assert.deepEqual((await view('media&offset=60')).media, initial.media.slice(60, 120));
  assert.equal((await view('products&q=TIA-' + initial.products[25].id)).products[0].id, initial.products[25].id);
  assert.equal((await view('products&status=draft')).matches, 0);
  const imported = initial.products.filter((p) => p.id.startsWith('design-'));
  assert.equal(imported.length, 1395);
  const cards = await (await fetch(base + '/api/shop/catalogue?cards=1')).json();
  const shopHtml = await (await fetch(base + '/shop/')).text();
  assert(shopHtml.includes('1–12 of ' + cards.products.length + ' items'));
  const counts = [...shopHtml.matchAll(/class="category-row"[^>]*>.*?<small[^>]*>(\d+)<\/small>/gs)];
  assert.equal(counts.length, new Set(cards.products.map((p) => p.category)).size);
  assert.equal(counts.reduce((sum, match) => sum + Number(match[1]), 0), cards.products.length);
  assert.deepEqual(
    cards.products.map((p) => p.id),
    initial.products.map((p) => p.id),
  );
  const sample = imported[42];
  const related = await (await fetch(base + '/api/shop/catalogue?item=' + sample.id)).json();
  const peers = initial.products.filter((p) => p.category === sample.category);
  const start = peers.indexOf(sample);
  const neighbors = [...peers.slice(start + 1), ...peers.slice(0, start)];
  const distance = (p) => sample.price === null ? 0 : p.price === null ? Infinity : Math.abs(p.price - sample.price);
  neighbors.sort((a, b) => distance(a) - distance(b));
  const ranked = [
    sample,
    ...neighbors.filter((p) => p.group === sample.group),
    ...neighbors.filter((p) => p.group !== sample.group),
  ];
  assert.deepEqual(related.products, ranked.slice(0, 5));
  const html = await (await fetch(base + '/shop/p/' + sample.id + '/')).text();
  assert.deepEqual(
    [...html.matchAll(/data-shop-id="([^"]+)"/g)].map((m) => m[1]),
    related.products.slice(1).map((p) => p.id),
  );
  assert.equal(total, imported.length + 9);
  assert.equal(new Set(imported.map((p) => p.category)).size, 15);
  assert.equal(new Set(imported.map((p) => p.group)).size, 43);
  assert.equal(new Set(imported.map((p) => p.id)).size, imported.length);
  assert.equal(new Set(imported.map((p) => p.images[0])).size, imported.length);
  assert.equal(new Set(imported.map((p) => p.name)).size, imported.length);
  console.log(
    'Catalogue bytes',
    Buffer.byteLength(JSON.stringify({ products: initial.products, categories: initial.categories })),
  );
  for (const p of imported) {
    assert(p.estimate && p.price > 0 && p.scope && p.description && p.alt && p.id.length <= 60);
    assert(p.name.length <= 80 && p.images.length === 1);
    assert(mediaKeys.has(p.images[0]));
    assert(mediaKeys.has(p.images[0].replace('.webp', '-sm.webp')));
  }
  assert.equal(mediaKeys.size, imported.length * 2);
  const testURL = base + imported[0].images[0];
  for (const url of [testURL, testURL.replace('.webp', '-sm.webp')]) {
    const image = await fetch(url);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('x-shop-storage'), 'r2');
    assert.equal(image.headers.get('content-type'), 'image/webp');
    assert.match(image.headers.get('cache-control'), /immutable/);
    assert.equal(
      Buffer.from(await image.arrayBuffer())
        .subarray(0, 4)
        .toString(),
      'RIFF',
    );
  }
  assert.equal((await fetch(base + '/designs/00000000000000.webp')).status, 404);
  const sitemapResponse = await fetch(base + '/shop-sitemap.xml');
  const sitemap = await sitemapResponse.text();
  // Every published product (designs + nine originals), /shop/, the
  // directory, and the indexable category/subcategory landing pages
  // (15 categories + 39 groups; the thin original furniture categories
  // and the four lone-subcategory duplicates stay out).
  assert.equal(sitemap.split('<loc>').length - 1, total + 2 + 15 + 39);
  for (const path of [
    '/shop/',
    '/shop/directory/',
    '/shop/1/',
    '/shop-details/',
    '/shop/p/' + imported[0].id + '/',
    '/shop/category/walls/',
    '/shop/category/walls/tv-walls/',
    '/shop/category/bathroom/bathroom-vanity/',
  ])
    assert(sitemap.includes('https://tiadecors.com' + path), path);
  for (const path of [
    '/shop/category/sofas/',
    '/shop/category/chairs/',
    '/shop/category/tables/',
    '/shop/category/storage/',
  ])
    assert(!sitemap.includes('https://tiadecors.com' + path), path);
  const directory = await fetch(base + '/shop/directory/');
  assert.equal(directory.status, 200);
  assert((await directory.text()).includes(imported[0].id));
  // Revalidation caching: weak ETags per variant, 304 on match, 200 otherwise.
  const detailPath = '/shop/p/' + imported[0].id + '/';
  const cacheChecks = [
    ['/api/shop/catalogue', await fetch(base + '/api/shop/catalogue')],
    ['/api/shop/catalogue?cards=1', await fetch(base + '/api/shop/catalogue?cards=1')],
    ['/api/shop/catalogue?item=' + sample.id, await fetch(base + '/api/shop/catalogue?item=' + sample.id)],
    ['/shop/directory/', directory],
    ['/shop-sitemap.xml', sitemapResponse],
    [detailPath, await fetch(base + detailPath)],
    ['/shop/', await fetch(base + '/shop/')],
  ];
  const etags = new Set();
  for (const [path, response] of cacheChecks) {
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate', path);
    const etag = response.headers.get('etag');
    assert.match(etag, /^W\/"shop-.+-r\d+-v\d+"$/, path);
    etags.add(etag);
    const hit = await conditional(path, etag);
    assert.equal(hit.status, 304, path);
    assert.equal(await hit.text(), '', path);
    assert.equal(hit.headers.get('etag'), etag, path);
    assert.equal((await conditional(path, '"unrelated", ' + etag)).status, 304, path);
    assert.equal((await conditional(path, etag.replace('W/', ''))).status, 304, path);
    assert.equal((await conditional(path, '*')).status, 304, path);
    assert.equal((await conditional(path, 'W/"shop-stale-r0-v1"')).status, 200, path);
    assert.equal((await conditional(path, 'not-an-etag')).status, 200, path);
  }
  assert.equal(etags.size, cacheChecks.length);
  const sitemapEtag = sitemapResponse.headers.get('etag');
  const head = await conditional('/api/shop/catalogue', cacheChecks[0][1].headers.get('etag'), 'HEAD');
  assert.equal(head.status, 304);
  assert.equal((await fetch(base + '/api/shop/catalogue', { method: 'HEAD' })).status, 200);
  // Category and subcategory landing pages: server-rendered cards, count,
  // schema, canonical, pagination and revalidation caching.
  const walls = await fetch(base + '/shop/category/walls/');
  assert.equal(walls.status, 200);
  assert.equal(walls.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  const wallsHtml = await walls.text();
  assert(wallsHtml.includes('Feature wall designs in Dubai'));
  assert.match(wallsHtml, /<h1[ >]/);
  assert(wallsHtml.includes('389 designs'));
  assert(wallsHtml.includes('/services/interior-design-and-planning/'));
  const serviceHtml = await (await fetch(base + '/services/interior-design-and-planning/')).text();
  assert(serviceHtml.includes('/shop/category/walls/'));
  assert((await (await fetch(base + '/shop/1/')).text()).includes('"@type":"Product"'));
  assert(wallsHtml.includes('rel="canonical" href="https://tiadecors.com/shop/category/walls/"'));
  assert(wallsHtml.includes('"@type":"ItemList"'));
  assert(wallsHtml.includes('"@type":"BreadcrumbList"'));
  assert(wallsHtml.includes('/shop/category/walls/tv-walls/'));
  assert.equal((wallsHtml.match(/data-shop-id=/g) || []).length, 24);
  assert(!wallsHtml.includes('noindex'));
  const wallsEtag = walls.headers.get('etag');
  assert.match(wallsEtag, /^W\/"shop-cat-walls-p1-r\d+-v\d+"$/);
  assert.equal((await conditional('/shop/category/walls/', wallsEtag.replace(/-v\d+"/, '-v14"'))).status, 200);
  assert.equal((await conditional('/shop/category/walls/', wallsEtag)).status, 304);
  assert.equal((await conditional('/shop/category/walls/', '*')).status, 304);
  const wallsPage2 = await fetch(base + '/shop/category/walls/?page=2');
  assert.equal(wallsPage2.status, 200);
  const wallsPage2Html = await wallsPage2.text();
  assert(wallsPage2Html.includes('Showing 25–48 of 389 designs'));
  assert(wallsPage2Html.includes('rel="canonical" href="https://tiadecors.com/shop/category/walls/?page=2"'));
  assert(wallsPage2Html.includes('rel="prev"'));
  assert(wallsPage2Html.includes('rel="next"'));
  assert.notEqual(wallsPage2.headers.get('etag'), wallsEtag);
  const wallsLast = await fetch(base + '/shop/category/walls/?page=17');
  assert.equal(wallsLast.status, 200);
  assert((await wallsLast.text()).includes('Showing 385–389 of 389 designs'));
  for (const path of [
    '/shop/category/walls/?page=18',
    '/shop/category/walls/?page=0',
    '/shop/category/walls/?page=abc',
    '/shop/category/no-such-category/',
    '/shop/category/walls/no-such-group/',
    '/shop/category/bathroom/tv-walls/',
  ]) {
    const missing = await fetch(base + path, { headers: { 'if-none-match': '*' } });
    assert.equal(missing.status, 404, path);
    assert.equal(missing.headers.get('cache-control'), 'no-store', path);
    assert.equal(missing.headers.get('etag'), null, path);
  }
  const pageOne = await fetch(base + '/shop/category/walls/?page=1', { redirect: 'manual' });
  assert.equal(pageOne.status, 301);
  assert.equal(pageOne.headers.get('location'), '/shop/category/walls/');
  const vanityPage = await fetch(base + '/shop/category/bathroom/bathroom-vanity/');
  assert.equal(vanityPage.status, 200);
  const vanityHtml = await vanityPage.text();
  assert(vanityHtml.includes('Bathroom Vanity designs in Dubai'));
  assert(vanityHtml.includes('48 designs'));
  assert(vanityHtml.includes('/shop/category/bathroom/powder-room/'));
  assert.equal(
    (await conditional('/shop/category/bathroom/bathroom-vanity/', vanityPage.headers.get('etag'))).status,
    304,
  );
  // Thin original furniture categories render but stay out of the index.
  const sofas = await fetch(base + '/shop/category/sofas/');
  assert.equal(sofas.status, 200);
  assert((await sofas.text()).includes('noindex, follow'));
  const cornerDuplicate = await fetch(base + '/shop/category/corner/corner/');
  assert.equal(cornerDuplicate.status, 200);
  assert((await cornerDuplicate.text()).includes('noindex, follow'));
  // Homepage, sector and directory links point at landing pages.
  const homeHtml = await (await fetch(base + '/')).text();
  assert(homeHtml.includes('href="/shop/category/walls/"'));
  assert(!homeHtml.includes('/shop/?category='));
  const directoryHtml = await (await fetch(base + '/shop/directory/')).text();
  assert(directoryHtml.includes('href="/shop/category/bathroom/"'));
  assert(!directoryHtml.includes('/assets/js/'));
  assert(!directoryHtml.includes('venobox.min.css') && !directoryHtml.includes('/assets/css/animation.css'));
  browser = await chromium.launch();
  await boardChecks(browser,base);
  await checkFilterLayout(browser,base);
  await checkBoardChanges(browser, base, cards.products);
  await checkLookupRecovery(browser, base, cards.products);
  await checkPageStructure(browser, base);
  await checkQuoteSelection(browser, base);
  await checkEnquiryRelease(browser, base);
  for (const width of [320, 390, 1440]) {
    for (const journey of Object.values(selectionJourneys)) await runSelectionJourney(browser, base, width, journey);
  }
  console.log('Selection repair, import, reload and draft switching passed at all widths.');
  await checkSelectionLimits(browser, base, cards.products);
  await checkEnquiryLines(browser, base, cards.products);
  await checkComparison(browser, base);
  await checkPortfolioLabels(browser, base);
  await checkOpenings(browser, base);
  await checkSearchRecovery(browser, base, cards);
  await checkBlog(browser, base, headers);
  const page = await browser.newPage({ extraHTTPHeaders: headers, viewport: { width: 1440, height: 1070 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('requestfailed', (request) => {
    if (request.failure()?.errorText === 'net::ERR_NAME_NOT_RESOLVED')
      console.error('DNS lookup failed for', new URL(request.url()).hostname, request.resourceType());
  });
  page.on('response', async (res) => {
    if (res.url() === api && !res.ok()) console.error('Admin API:', res.status(), (await res.json()).error);
  });
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on('console', (m) => {
    if (m.text().includes('violates the following Content Security Policy')) errors.push(m.text());
    if (m.type() === 'error') console.error(m.text().slice(0, 160));
  });
  const response = await page.goto(base + '/admin/');
  await page.locator('#operations .history').waitFor({ state: 'attached' });
  assert.equal(await page.locator('#operations .unused').count(), 1);
  assert.equal(response.status(), 200);
  await page.waitForSelector('tbody tr');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: '.astro/shop-admin.png', fullPage: true });
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.screenshot({ path: '.astro/shop-add-product.png' });
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Media library' }).click();
  await page.waitForSelector('#results .gallery img');
  // A lazy image may never start loading outside Chromium's viewport.
  for (const img of await page.locator('#results .gallery img').all()) {
    await img.scrollIntoViewIfNeeded();
    await img.evaluate((element) => element.decode());
  }
  const deletes = page.getByRole('button', { name: /^Delete image / });
  assert.equal(await deletes.count(), 0);
  const removeUpload = (id) => ({ action: 'deleteImage', id, confirmed: true });
  assert.equal((await post({ revision: 0, change: removeUpload('/assets/img/shop/shop-1.webp') })).status, 400);
  await page.screenshot({ path: '.astro/shop-library.png', fullPage: true });
  await page.getByRole('link', { name: 'Overview' }).click();
  await page.waitForSelector('tbody tr');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '.astro/shop-mobile.png', fullPage: true });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('#show-nav');
  await page.click('nav a[href="#categories"]');
  await page.click('#create');
  await page.fill('#category input', 'Studio lighting');
  await page.click('#category .primary');
  await page.locator('tbody').getByText('Studio lighting', { exact: true }).first().waitFor();
  assert.equal((await post({ revision: 0, change: { action: 'category', name: 'Old' } })).status, 409);
  await page.click('#show-nav');
  await page.click('nav a[href="#products"]');
  await page.click('#create');
  await page.fill('#product [name=name]', 'Studio pendant');
  await page.selectOption('#product [name=category]', 'Studio lighting');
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
  const upload = draft.images[0];
  const uploadId = upload.split('/').pop().split('.')[0];
  const deleteUpload = removeUpload(uploadId);
  const draftRevision = (await read()).revision;
  assert.equal((await post({ revision: draftRevision, change: deleteUpload })).status, 409);
  await page.click('#show-nav');
  await page.getByRole('link', { name: 'Media library' }).click();
  await page.waitForSelector('#results .gallery img');
  assert.equal(await deletes.count(), 0);
  await page.click('#show-nav');
  await page.getByRole('link', { name: 'Products' }).click();
  assert.equal((await publicShop()).products.length, total);
  assert.equal((await fetch(base + draft.images[0])).status, 404);
  // The generated thumbnail is exactly as private as the full upload.
  assert.equal((await fetch(base + draft.images[0].replace('.webp', '-sm.webp'))).status, 404);
  assert.equal((await fetch(base + '/api/shop/catalogue?item=' + draft.id)).status, 404);
  const url = base + '/shop/p/' + draft.id + '/';
  assert.equal((await fetch(url)).status, 404);
  for (const path of ['/shop/p/' + draft.id + '/', '/api/shop/catalogue?item=' + draft.id]) {
    const draftCheck = await conditional(path, '*');
    assert.equal(draftCheck.status, 404, path);
    assert.equal(draftCheck.headers.get('etag'), null, path);
    assert.equal(draftCheck.headers.get('cache-control'), 'no-store', path);
  }
  await page.reload();
  await page.click('[aria-label="Edit Studio pendant"]');
  await page.selectOption('#product [name=status]', 'published');
  await page.click('#product .primary');
  await page.waitForSelector('#editor', { state: 'hidden' });
  assert.equal((await publicShop()).products.length, total + 1);
  assert.equal((await post({ revision: (await read()).revision, change: deleteUpload })).status, 409);
  const image = await fetch(base + draft.images[0]);
  assert.equal(image.status, 200);
  const bytes = Buffer.from(await image.arrayBuffer());
  assert.equal(bytes.subarray(0, 4).toString(), 'RIFF');
  assert.equal(image.headers.get('content-type'), 'image/webp');
  assert.equal(image.headers.get('cache-control'), 'private, no-store');
  // The browser upload stored a card thumbnail alongside the full image.
  const thumbImage = await fetch(base + draft.images[0].replace('.webp', '-sm.webp'));
  assert.equal(thumbImage.status, 200);
  assert.equal(thumbImage.headers.get('content-type'), 'image/webp');
  assert.equal(thumbImage.headers.get('cache-control'), 'private, no-store');
  const thumbBytes = Buffer.from(await thumbImage.arrayBuffer());
  assert.equal(thumbBytes.subarray(0, 4).toString(), 'RIFF');
  assert(thumbBytes.length < bytes.length);
  const adminThumb = await fetch(api + '?image=' + uploadId + '&thumb', { headers });
  assert.equal(adminThumb.status, 200);
  assert.deepEqual(Buffer.from(await adminThumb.arrayBuffer()), thumbBytes);
  const plainShop = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await plainShop.goto(base + '/shop/?category=Bathroom');
  assert(await plainShop.locator('.category-strip a[href="/shop/category/bathroom/"]').isVisible());
  await plainShop.goto(base + '/shop/p/design-pebble-bathroom-vanity-01001/');
  assert(await plainShop.locator('.design-summary .price').isVisible());
  assert.match(await plainShop.locator('.sticky-enquire').getAttribute('href'), /ref=TIA-design-pebble/);
  await plainShop.goto(base + '/contact/');
  await plainShop.locator('.contact-options a[href="#enquiry-name"]').click();
  assert(await plainShop.locator('#enquiry-name').evaluate((el) => el === document.activeElement));
  await plainShop.close();
  await checkDiscovery(browser, base, sitemap);
  await checkSharedRecovery(browser, base);
  const blocked = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await blocked.context().route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
  await blocked.route('**/api/shop/catalogue?cards=1', (route) => route.abort());
  await blocked.goto(base + '/shop/?category=Bathroom');
  await assert.rejects(checkBathroomResults(blocked), /Live filters unavailable/);
  await blocked.unrouteAll();
  const retryFilters = blocked.getByRole('button', { name: 'Retry filters' });
  await retryFilters.press('Enter');
  await checkBathroomResults(blocked);
  assert.equal(await retryFilters.count(), 0);
  assert.equal(new URL(blocked.url()).searchParams.get('category'), 'Bathroom');
  for (const width of [390, 1440]) {
    await blocked.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await blocked.reload();
    await checkBathroomResults(blocked);
    assert.equal(await blocked.locator('.library-title h2').innerText(), 'Bathroom');
    await blocked.screenshot({ path: '.astro/filtered-' + width + '.jpg' });
  }
  await blocked.setViewportSize({ width: 320, height: 780 });
  const known = 'design-pebble-bathroom-vanity-01001';
  const broken = base + '/contact/?designs=' + known + ',missing-design&qty=3';
  await blocked.goto(broken);
  const repairForm = blocked.locator('#enquiry');
  const notes = repairForm.locator('textarea');
  await notes.fill('Retain these notes');
  assert(await repairForm.locator('[type=submit]').isDisabled());
  await repairForm.locator('[data-remove]').click();
  await repairForm.locator('[data-send]:enabled').waitFor();
  assert.equal(await notes.inputValue(), 'Retain these notes');
  assert.equal(await repairForm.locator('[name=designs]').inputValue(), known);
  await blocked.route('**/api/shop/catalogue?designs=*', async (route) => {
    await delay(500);
    await route.fulfill({ status: 503 });
  });
  await blocked.goto(broken + ',2');
  await notes.fill('Retain withdrawal note');
  await repairForm.locator('[data-retry]').waitFor();
  assert.equal(await blocked.locator('#contact-chat').getAttribute('href'), null);
  await blocked.unrouteAll();
  await repairForm.locator('[data-retry]').press('Enter');
  await repairForm.locator('[data-remove]').waitFor();
  assert(await repairForm.locator('[type=submit]').isDisabled());
  await repairForm.locator('[data-remove]').click();
  await repairForm.locator('[data-send]:enabled').waitFor();
  assert.equal(await notes.inputValue(), 'Retain withdrawal note');
  assert.equal(await repairForm.locator('[name=quantities]').inputValue(), '3');
  assert(!(await blocked.locator('#contact-chat').getAttribute('href')).includes('missing-design'));
  await blocked.goto(broken);
  await repairForm.locator('[data-start]').click();
  assert(await notes.evaluate((el) => el.required));
  assert.equal(await repairForm.locator('[name=designs]').inputValue(), '');
  await blocked.close();
  const attribution = await browser.newPage();
  const signals = [];
  await attribution.route('**/api/conversion', async (route) => {
    const body = route.request().postDataJSON();
    if (body.entry) signals.push(body);
    await route.fulfill({ status: 204 });
  });
  await attribution.goto(base + '/services/architectural-design/?ref=private#ignored');
  await attribution.waitForFunction(
    () => sessionStorage.getItem('tia-entry-page') === '/services/architectural-design',
  );
  await attribution.goto(base + '/contact/');
  const entryStarted = attribution.waitForResponse(
    (r) => r.url().endsWith('/api/conversion') && r.request().postDataJSON().signal === 'enquiry_start',
  );
  await attribution.evaluate(() =>
    window.dispatchEvent(new CustomEvent('tia:conversion', { detail: 'enquiry_start' })),
  );
  await entryStarted;
  await attribution.close();
  assert.deepEqual(signals, [
    { entry: '/services/architectural-design', signal: 'visit' },
    { entry: '/services/architectural-design', signal: 'enquiry_start' },
  ]);
  const journey = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
  journey.setDefaultTimeout(9000);
  await journey.route('**/api/mail', (route) => route.abort());
  await journey.goto(base + '/portfolio-details/?ref=ignored');
  await journey.locator('a[href="#project-ideas"]').tap();
  const bathroom = journey.locator('#project-ideas a[href="/shop/category/bathroom/"]');
  await bathroom.tap();
  await journey.waitForURL(base + '/shop/category/bathroom/');
  const card = journey.locator('.shop-item[data-shop-id]').first();
  const design = await card.getAttribute('data-shop-id');
  await card.locator('.title a').tap();
  await journey.waitForURL(base + '/shop/p/' + design + '/');
  assert.equal(await journey.locator('#item-enquiry [name=ref]').inputValue(), 'TIA-' + design);
  await journey.locator('#item-enquiry [name=quantity]').fill('2');
  await journey.locator('.sticky-enquire').tap();
  await journey.locator('#quote:visible').waitFor();
  assert.equal(await journey.locator('#quote [name=designs]').inputValue(), design);
  assert.equal(
    await journey
      .locator('#quote [name=quantities]')
      .inputValue()
      .then((value) => value.split(',')[0]),
    '2',
  );
  assert.equal(await journey.evaluate(() => sessionStorage.getItem('tia-entry-page')), '/portfolio-details');
  await journey.keyboard.press('Escape');
  await journey.goBack();
  assert.equal(journey.url(), base + '/shop/category/bathroom/');
  assert.equal(await card.getAttribute('data-shop-id'), design);
  await journey.close();
  const visitor = await browser.newPage();
  visitor.setDefaultTimeout(9000);
  await visitor.addInitScript(() => {
    window.turnstile = {
      render(_el, options) {
        options.callback('mock-security');
        return 'mock-widget';
      },
      reset() {},
    };
  });
  await visitor.context().route('https://wa.me/**', (route) => route.abort());
  await visitor.route('**/api/mail', (route) => route.fulfill({ status: 502, body: 'Please try again.' }));
  visitor.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await visitor.goto(base + '/shop/');
  await visitor.locator('#product-pages:visible').waitFor();
  assert.equal(await visitor.locator('[data-category]').count(), 12);
  // The SSR pager is visible before the client catalogue binds its handlers;
  // the sidebar links only exist once enhancement has run.
  await visitor.locator('.sidebar-list a.category-link').first().waitFor();
  const query = visitor.locator('.shop-grid input[type=search]');
  await visitor.locator('.sidebar-list button[data-group]').first().waitFor({ state: 'attached' });
  assert.equal(await visitor.locator('.features a').count(), 3);
  // A hidden tab can lose its debounce timer. Change visibility with the
  // clock stopped, then simulate a stalled fetch and resume the same query.
  const background = await browser.newPage();
  let requests = 0;
  await background.route('**/api/design-search', async (route) => {
    if (++requests === 1) return;
    await route.fulfill({ json: { hits: [{ id: sample.id, score: 0.9 }] } });
  });
  await background.clock.install();
  await background.goto(base + '/shop/');
  await background.locator('.sidebar-list button[data-group]').first().waitFor({ state: 'attached' });
  await background.clock.pauseAt(new Date((await background.evaluate(() => Date.now())) + 1000));
  const visibility = (hidden) =>
    background.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  const started = background.waitForRequest('**/api/design-search');
  await background.locator('.shop-grid input[type=search]').fill('warm minimalist walnut wall panels');
  await visibility(true);
  await started;
  const aborted = background.waitForEvent('requestfailed', (request) => request.url().endsWith('/api/design-search'));
  await background.clock.fastForward(10001);
  await aborted;
  await visibility(false);
  await background.locator('.top-grid-content [role=status]').filter({ hasText: 'Best matches' }).waitFor();
  await background.clock.fastForward(1000);
  assert.equal(requests, 2);
  await background.close();
  await visitor.locator('#min-aed').fill('100');
  await visitor.locator('#max-aed').fill('10');
  assert.match(await visitor.locator('#price-warning').innerText(), /valid range/);
  await visitor.locator('#max-aed').fill('7000');
  assert.equal(new URL(visitor.url()).searchParams.get('max'), '7000');
  await visitor.reload();
  await visitor.locator('.sidebar-list button[data-group]').first().waitFor({ state: 'attached' });
  assert.equal(await visitor.locator('#min-aed').inputValue(), '100');
  assert.equal(await visitor.locator('#max-aed').inputValue(), '7000');
  await visitor.locator('#clear-products').click();
  await query.fill('vanity');
  await visitor.locator('#suggestions img').first().waitFor();
  const searched = visitor.waitForRequest((r) =>
    r.url().endsWith('/api/conversion') && r.postDataJSON().signal === 'search_hit');
  await query.press('Enter');
  assert.deepEqual((await searched).postDataJSON(), { entry: '/shop', signal: 'search_hit' });
  await query.fill('');
  await query.click();
  await visitor.getByRole('button', { name: 'Clear recent searches' }).click();
  await visitor.selectOption('#look-material', 'wood');
  assert.equal(new URL(visitor.url()).searchParams.get('material'), 'wood');
  assert(await visitor.locator('[data-category]').count() > 0);
  await visitor.reload();
  await visitor.locator('.looks:visible').waitFor();
  assert.equal(await visitor.locator('#look-material').inputValue(), 'wood');
  await query.fill('walnut unavailablezzz');
  assert.match(await visitor.locator('#alternatives a').first().innerText(), /walnut/i);
  await visitor.locator('#drop-query').click();
  assert.equal(await visitor.locator('#look-material').inputValue(), 'wood');
  await visitor.locator('#clear-products').click();
  assert.equal(await visitor.locator('#look-material').inputValue(), '');
  await query.fill('zzzauditmissing');
  assert.equal(await visitor.locator('#alternatives a').count(), 0);
  assert(await visitor.locator('#browse-categories').isVisible());
  const noMatch = visitor.waitForRequest((r) =>
    r.url().endsWith('/api/conversion') && r.postDataJSON().signal === 'search_empty');
  await query.press('Enter');
  assert.deepEqual((await noMatch).postDataJSON(), { entry: '/shop', signal: 'search_empty' });
  await visitor.locator('#reset-search').click();
  assert.equal(await query.inputValue(), '');
  assert.equal(await visitor.locator('[data-category]').count(), 12);
  assert.match(await visitor.locator('.top-grid-content [role=status]').innerText(), /^1–12/);
  assert.equal(await visitor.locator('#board-status').innerText(), '');
  await visitor.getByRole('button', { name: 'Next', exact: true }).click();
  await visitor.waitForURL(/[?&]page=2/);
  assert.equal(await visitor.locator('.sidebar-list a.category-link[href="/shop/category/bathroom/"]').count(), 1);
  assert.equal(
    await visitor.locator('.sidebar-list a.group-link[href="/shop/category/bathroom/bathroom-vanity/"]').count(),
    1,
  );
  await visitor.getByRole('checkbox', { name: /Bathroom/ }).check();
  await visitor.getByRole('button', { name: /Bathroom Vanity/ }).click();
  await visitor.waitForFunction(() => document.querySelector('#design-type')?.value === 'Bathroom Vanity');
  assert.equal(new URL(visitor.url()).searchParams.get('type'), 'Bathroom Vanity');
  await visitor.selectOption('#order', 'low');
  await visitor
    .locator('[data-category] img')
    .first()
    .evaluate((img) => img.decode());
  await visitor.locator('.collection-intro').scrollIntoViewIfNeeded();
  await visitor.screenshot({ path: '.astro/catalogue-desktop.jpg' });
  assert(
    await visitor.locator('[data-category]').evaluateAll((els) => els.every((e) => e.dataset.category === 'Bathroom')),
  );
  await visitor.setViewportSize({ width: 390, height: 844 });
  await visitor.reload();
  await visitor.locator('.sidebar-list button[data-group]').first().waitFor({ state: 'attached' });
  assert.equal(await visitor.locator('#design-type').inputValue(), 'Bathroom Vanity');
  const categories = visitor.locator('#filters-open');
  await categories.click();
  assert(await visitor.locator('#filter-drawer').isVisible());
  await visitor.selectOption('#look-style', 'curves');
  assert.equal(new URL(visitor.url()).searchParams.get('style'), 'curves');
  await visitor.selectOption('#look-style', '');
  assert(await visitor.locator('#filter-drawer').evaluate(el => el.scrollWidth <= el.clientWidth));
  const vanity = visitor.locator('.sidebar-list button[data-group="Bathroom Vanity"]');
  assert.equal(await vanity.getAttribute('aria-pressed'), 'true');
  await vanity.click();
  assert.equal(await visitor.locator('#design-type').inputValue(), '');
  await visitor.keyboard.press('Escape');
  assert(await categories.evaluate((el) => el === document.activeElement));
  await visitor.selectOption('#design-type', 'Bathroom Vanity');
  assert.equal(await vanity.getAttribute('aria-pressed'), 'true');
  await visitor.locator('#active-filters button').last().click();
  assert.equal(await visitor.locator('#design-type').inputValue(), '');
  await visitor.selectOption('#design-type', 'Bathroom Vanity');
  await categories.click();
  await visitor.locator('#filter-drawer button').first().click();
  assert(await visitor.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await visitor.locator('.collection-intro').evaluate((el) => el.scrollIntoView());
  await visitor.screenshot({ path: '.astro/catalogue-mobile.jpg' });

  const shown = visitor.locator('.collection-grid .shop-item').first();
  const cardId = await shown.getAttribute('data-shop-id');
  assert(
    new URL(await shown.locator('.card-chat').getAttribute('href')).searchParams.get('text').includes('TIA-' + cardId),
  );
  await shown.locator('.preview-photo').click();
  const viewer = visitor.locator('#design-viewer');
  await visitor.keyboard.press('ArrowRight');
  assert.match(await viewer.locator('span').innerText(), /2 \/ 12/);
  await visitor.locator('#photo-zoom').click();
  assert.equal(await visitor.locator('#photo-zoom').getAttribute('aria-pressed'), 'true');
  await visitor.keyboard.press('Escape');
  await shown.locator('.enquire-link').click();
  const quote = visitor.locator('#quote');
  assert.equal(await quote.locator('[name=designs]').inputValue(), cardId);
  await quote.locator('[name=fullname]').fill('Example visitor');
  await quote.locator('[name=phone]').fill('0000000000');
  await quote.locator('[name=email]').fill('visitor@example.test');
  await quote.locator('[data-brief] summary').click();
  assert(await quote.locator('[name=area]').isVisible());
  await quote.locator('[name=area]').fill('Sample area');
  const request = visitor.waitForRequest('**/api/mail');
  await quote.locator('[type=submit]').click();
  const sent = new URLSearchParams((await request).postData());
  assert.equal(sent.get('cf-turnstile-response'), 'mock-security');
  assert.equal(sent.get('area'), 'Sample area');
  await quote.locator('.form-feedback.error').waitFor();
  assert.equal(await quote.locator('[name=email]').inputValue(), 'visitor@example.test');
  assert.equal(await quote.locator('[name=designs]').inputValue(), cardId);
  assert.equal(await quote.locator('[name=area]').inputValue(), 'Sample area');
  assert(await visitor.locator('#quick-quote').evaluate((el) => el.scrollWidth <= el.clientWidth));
  await visitor.screenshot({ path: '.astro/quick-quote.jpg' });
  const wa = quote.locator('[data-chat=quote]');
  const click = visitor.waitForRequest((r) => r.url().endsWith('/api/demand') && r.postData()?.includes('chat-quote'));
  await wa.click();
  const guide = visitor.locator('#chat-guide');
  await guide.locator('select').selectOption('Arrange a site visit');
  assert((await guide.locator('#chat-preview').innerText()).includes('Sample area'));
  await visitor.keyboard.press('Escape');
  await visitor.keyboard.press('Escape');
  await visitor.reload();
  await visitor.locator('#resume-chat').click();
  assert.equal(await guide.locator('select').inputValue(), 'Arrange a site visit');
  const outbound = guide.locator('a');
  const draftText = new URL(await outbound.getAttribute('href')).searchParams.get('text');
  assert(draftText.includes('Arrange a site visit'));
  await visitor.screenshot({ path: '.astro/guide-mobile.jpg' });
  await outbound.click();
  assert.deepEqual(JSON.parse((await click).postData()), { signal: 'chat-quote', value: cardId });
  await guide.waitFor({ state: 'hidden' });
  assert.equal(await visitor.evaluate(() => sessionStorage.getItem('tia-chat-v1')), null);
  assert(draftText.includes('Sample area') && !draftText.includes('visitor@example.test'));
  await visitor.keyboard.press('Escape');
  const cardLink = visitor.locator('.collection-grid .title a').nth(4);
  await cardLink.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const previousScroll = await visitor.evaluate(() => scrollY);
  await cardLink.click();
  await visitor.waitForSelector('.design-scope');
  await visitor.locator('.product-details-img img').evaluate((img) => img.decode());
  assert(await visitor.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const width of [390, 1440]) {
    await visitor.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await visitor.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    assert(await visitor.locator('.design-summary').evaluate((el) =>
      el.getBoundingClientRect().bottom < innerHeight &&
      el.getBoundingClientRect().bottom <= document.querySelector('.open-photo').getBoundingClientRect().top));
    assert.equal(await visitor.locator('.page-header').count(), 0);
    await visitor.screenshot({ path: '.astro/detail-' + width + '.jpg' });
  }
  await visitor.setViewportSize({ width: 390, height: 844 });
  await visitor.locator('.design-scope summary').click();
  assert(await visitor.locator('.design-scope p').isVisible());
  await visitor.screenshot({ path: '.astro/design-mobile.jpg' });
  assert((await visitor.locator('.design-summary .price').innerText()).includes('AED'));
  assert((await visitor.locator('h1').innerText()).toLowerCase().includes('vanity'));
  await visitor.waitForLoadState('load');
  await visitor.locator('#item-enquiry input[name=quantity]').fill('3');
  const expectedRef = 'TIA-' + (await visitor.locator('[data-product]').getAttribute('data-product'));
  for (const selector of ['.product-meta a', '#enquiries a', '.quick-link', '.sticky-enquire']) {
    const url = new URL(await visitor.locator(selector).first().evaluate((link) => link.href));
    assert.equal(url.searchParams.get('quantity'), '3', selector);
    assert.equal(url.searchParams.get('ref'), expectedRef);
  }
  assert(
    new URL(await visitor.locator('.sticky-enquire-bar .whatsapp-cta').getAttribute('href')).searchParams
      .get('text')
      .includes('Quantity: 3'),
  );
  await visitor.locator('.sticky-enquire').click();
  assert.equal(
    await visitor
      .locator('#quote [name=quantities]')
      .inputValue()
      .then((value) => value.split(',')[0]),
    '3',
  );
  await visitor.keyboard.press('Escape');
  await visitor.locator('#open-recent').click();
  await visitor.locator('#board-items input').first().waitFor();
  assert.equal(
    await visitor.locator('#board-items input').first().inputValue(),
    await visitor.locator('[data-product]').getAttribute('data-product'),
  );
  await visitor.locator('#clear-recent').click();
  assert(await visitor.locator('#open-recent').isHidden());
  // Offline media fixtures can be square. Exercise a tall design on stacked and split layouts.
  const photo = visitor.locator('.product-details-img img');
  await photo.evaluate((img) => (img.style.aspectRatio = '9 / 16'));
  for (const width of [390, 820, 1440]) {
    await visitor.setViewportSize({ width, height: 1000 });
    const [image, gallery, info] = await visitor.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      return ['.product-details-img img', '#shop-gallery', '.product-info'].map((selector) =>
        document.querySelector(selector).getBoundingClientRect().toJSON(),
      );
    });
    assert(gallery.y >= image.y + image.height - 1, 'Gallery overlaps photo at ' + width);
    if (width < 992) assert(info.y > gallery.y + gallery.height, 'Details overlap gallery at ' + width);
    else assert(info.x >= image.x + image.width, 'Details overlap photo at ' + width);
  }
  await visitor.setViewportSize({ width: 390, height: 844 });
  await visitor.goBack();
  await visitor.waitForFunction((y) => Math.abs(scrollY - y) < 24, previousScroll);
  assert.equal(await visitor.locator('#design-type').inputValue(), 'Bathroom Vanity');
  await visitor.goto(base + '/shop/');
  await visitor.locator('.sidebar-list a.group-link').first().waitFor({ state: 'attached' });
  await visitor.setViewportSize({ width: 1440, height: 1000 });
  const searchBox = visitor.getByRole('searchbox', { name: 'Search products' });
  await searchBox.fill('TIA-01001');
  assert.equal(await visitor.locator('[data-category]:visible').count(), 1);
  assert((await visitor.locator('[data-category]:visible .title a').innerText()).includes('01001'));
  await searchBox.fill('vanity pebble');
  assert((await visitor.locator('[data-category]:visible').count()) >= 1);
  await searchBox.fill('Studio pendant');
  assert.equal(await visitor.locator('[data-category]:visible').count(), 1);
  await visitor.locator('[data-category]:visible .title a').click();
  await visitor.waitForURL(url);
  await visitor.waitForSelector('#item-enquiry');
  assert.equal(await visitor.locator('.shop-inner .shop-item').count(), 0);
  assert.equal(await visitor.locator('#item-enquiry [name=topic]').inputValue(), draft.name);
  assert.equal(await visitor.locator('#item-enquiry [name=ref]').inputValue(), 'TIA-' + draft.id);
  assert.equal(await visitor.locator('#item-enquiry [name=price]').inputValue(), 'AED 700.25');
  assert.equal(await visitor.locator('#item-enquiry [name=url]').inputValue(), '/shop/p/' + draft.id + '/');
  const whatsappHref = await visitor.locator('.whatsapp-cta').first().getAttribute('href');
  assert(whatsappHref.startsWith('https://wa.me/971568058711?text='));
  assert(decodeURIComponent(whatsappHref).includes('TIA-' + draft.id));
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
  assert.equal((await change({ action: 'removeCategory', name: 'Studio lighting' })).status, 400);
  assert.equal(
    (await change({ action: 'product', product: { ...draft, images: ['https://example.test/photo'] } })).status,
    400,
  );
  assert.equal((await change({ action: 'category', name: 'Seating', previous: 'Sofas' })).status, 200);
  const sofa = (await read()).products.find((p) => p.id === '1');
  assert.equal(sofa.category, 'Seating');
  assert.equal((await fetch(base + '/shop/category/sofas/')).status, 200);
  const alias = await fetch(base + '/shop/category/seating/', { redirect: 'manual' });
  assert.equal(alias.status, 301);
  assert.equal(new URL(alias.headers.get('location'), base).pathname, '/shop/category/sofas/');
  assert.equal((await change({ action: 'category', name: 'Sofas' }, 1)).status, 400);
  assert.equal(
    (await change({ action: 'product', product: { ...sofa, name: 'Stone grey sofa', price: 540 } }, 1)).status,
    200,
  );
  await visitor.goto(base + '/shop/1/');
  await visitor.getByRole('heading', { name: 'Stone grey sofa', exact: true }).waitFor();
  assert.equal(await visitor.locator('#item-enquiry [name=topic]').inputValue(), 'Stone grey sofa');
  assert.equal(await visitor.locator('.design-summary .price').textContent(), 'AED 540');
  assert.equal((await change({ action: 'product', product: { ...sofa, status: 'draft' } }, 2)).status, 400);
  assert.equal((await change({ action: 'product', product: draft }, 2)).status, 200);
  assert.equal((await fetch(url)).status, 404);
  await page.reload();
  await page.click('[aria-label="Edit Studio pendant"]');
  const nameField = page.locator('#product [name=name]');
  await nameField.fill('Unsaved name');
  const discard = page.locator('#discard');
  const draftPrompt = page.getByRole('dialog', { name: 'Delete draft?' });
  const cancelDraft = draftPrompt.getByRole('button', { name: 'Cancel' });
  const confirmDraft = draftPrompt.getByRole('button', { name: 'Delete draft' });
  const beforeDiscard = await read();
  await discard.click();
  await draftPrompt.waitFor();
  assert((await draftPrompt.innerText()).includes(draft.name));
  assert.equal(await draftPrompt.locator('img').getAttribute('src'), '/admin/api?image=' + uploadId);
  await draftPrompt.locator('img').evaluate((img) => img.decode());
  assert(await cancelDraft.evaluate((b) => document.activeElement === b));
  assert(await draftPrompt.evaluate((d) => d.scrollWidth <= d.clientWidth && d.offsetWidth <= innerWidth));
  await page.screenshot({ path: '.astro/shop-discard.png' });
  await cancelDraft.click();
  assert(await discard.evaluate((b) => document.activeElement === b));
  await discard.click();
  await page.keyboard.press('Escape');
  await draftPrompt.waitFor({ state: 'hidden' });
  assert.equal(await nameField.inputValue(), 'Unsaved name');
  assert.deepEqual(await read(), beforeDiscard);
  await page.setViewportSize({ width: 1440, height: 1070 });
  await discard.click();
  await confirmDraft.click();
  await page.waitForSelector('#editor', { state: 'hidden' });
  await page.getByText('Draft deleted', { exact: true }).waitFor();
  assert(await page.locator('#create').evaluate((b) => document.activeElement === b));
  const afterDiscard = await read();
  assert.deepEqual(
    afterDiscard.products,
    beforeDiscard.products.filter((p) => p.id !== draft.id),
  );
  assert.deepEqual(afterDiscard.media, beforeDiscard.media);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal((await change({ action: 'removeCategory', name: 'Studio lighting' }, 4)).status, 200);
  // The upload is now unused. An editor must explicitly confirm the selected thumbnail.
  const beforeDelete = await read();
  assert.equal(
    (await post({ revision: beforeDelete.revision, change: { ...deleteUpload, confirmed: false } })).status,
    400,
  );
  assert.equal((await post({ revision: draftRevision, change: deleteUpload })).status, 409);
  await page.reload();
  await page.waitForSelector('tbody tr');
  await page.click('#show-nav');
  await page.getByRole('link', { name: 'Media library' }).click();
  await deletes.click();
  const prompt = page.getByRole('dialog', { name: 'Delete unused image?' });
  await prompt.waitFor();
  assert.equal(await prompt.locator('img').getAttribute('src'), '/admin/api?image=' + uploadId);
  await prompt.locator('img').evaluate((img) => img.decode());
  assert(await prompt.getByRole('button', { name: 'Cancel' }).evaluate((b) => document.activeElement === b));
  await page.screenshot({ path: '.astro/shop-delete.png' });
  await prompt.getByRole('button', { name: 'Cancel' }).click();
  assert.deepEqual(await read(), beforeDelete);
  await deletes.click();
  await page.keyboard.press('Escape');
  await prompt.waitFor({ state: 'hidden' });
  assert.deepEqual(await read(), beforeDelete);

  // Another tab assigns the same image as a secondary gallery photo during confirmation.
  await deletes.click();
  const galleryDraft = { ...draft, id: '', category: 'Seating', images: [...draft.images].reverse() };
  const attached = await post({
    revision: beforeDelete.revision,
    change: { action: 'product', product: galleryDraft },
  });
  assert.equal(attached.status, 200);
  const linked = await attached.json();
  assert.equal((await post({ revision: linked.revision, change: deleteUpload })).status, 409);
  await prompt.getByRole('button', { name: 'Delete image' }).click();
  await prompt.getByRole('alert').waitFor();
  assert((await read()).media.includes(upload));
  await prompt.getByRole('button', { name: 'Cancel' }).click();
  assert.equal(
    (await post({ revision: linked.revision, change: { action: 'discard', id: linked.products[0].id } })).status,
    200,
  );
  await page.reload();
  await deletes.click();
  await prompt.getByRole('button', { name: 'Delete image' }).click();
  await prompt.waitFor({ state: 'hidden' });
  await page.reload();
  await page.getByText(initial.media.length + ' images', { exact: true }).waitFor();
  assert.equal(await deletes.count(), 0);
  const afterDelete = await read();
  assert.deepEqual(
    afterDelete.media,
    beforeDelete.media.filter((src) => src !== upload),
  );
  assert.deepEqual(afterDelete.products, beforeDelete.products);
  assert.equal((await fetch(api + '?image=' + uploadId, { headers })).status, 404);
  // Deleting the upload removed its thumbnail object too.
  assert.equal((await fetch(api + '?image=' + uploadId + '&thumb', { headers })).status, 404);
  assert.equal((await fetch(base + upload.replace('.webp', '-sm.webp'))).status, 404);
  assert.equal((await post({ revision: afterDelete.revision, change: deleteUpload })).status, 409);
  assert.equal(
    (await post({ revision: afterDelete.revision, change: { action: 'product', product: galleryDraft } })).status,
    400,
  );
  // A draft needs no cover. A concurrent edit must leave both dialogs open.
  const emptyDraft = { ...galleryDraft, images: [] };
  const created = await post({ revision: afterDelete.revision, change: { action: 'product', product: emptyDraft } });
  assert.equal(created.status, 200);
  const saved = await created.json();
  await page.setViewportSize({ width: 1440, height: 1070 });
  await page.reload();
  await page.getByRole('link', { name: 'Products' }).click();
  await page.click('[aria-label="Edit Studio pendant"]');
  await discard.click();
  await draftPrompt.waitFor();
  assert.equal(await draftPrompt.locator('img').count(), 0);
  const updated = { ...saved.products[0], name: 'Updated pendant' };
  assert.equal((await post({ revision: saved.revision, change: { action: 'product', product: updated } })).status, 200);
  await confirmDraft.click();
  await draftPrompt.getByRole('alert').waitFor();
  assert.equal((await read()).products.find((p) => p.id === updated.id).name, updated.name);
  await cancelDraft.click();
  assert.equal(await nameField.inputValue(), draft.name);
  // A digit-leading slug must reach the sitemap, and unpublishing must
  // invalidate validators immediately (404, never 304).
  const digit = {
    ...galleryDraft,
    id: '',
    name: '3D cache test',
    category: 'Seating',
    status: 'published',
    images: [initial.media[0]],
  };
  const digitCreated = await post({ revision: (await read()).revision, change: { action: 'product', product: digit } });
  assert.equal(digitCreated.status, 200);
  const digitProduct = (await read()).products.find((p) => p.name === '3D cache test');
  assert(digitProduct.id.startsWith('3d-'));
  const digitSitemap = await fetch(base + '/shop-sitemap.xml');
  assert((await digitSitemap.text()).includes('/shop/p/' + digitProduct.id + '/'));
  assert.notEqual(digitSitemap.headers.get('etag'), sitemapEtag);
  const digitDetail = await fetch(base + '/shop/p/' + digitProduct.id + '/');
  assert.equal(digitDetail.status, 200);
  const digitEtag = digitDetail.headers.get('etag');
  assert.equal((await conditional('/shop/p/' + digitProduct.id + '/', digitEtag)).status, 304);
  assert.equal(
    (
      await post({
        revision: (await read()).revision,
        change: { action: 'product', product: { ...digitProduct, status: 'draft' } },
      })
    ).status,
    200,
  );
  assert.equal((await conditional('/shop/p/' + digitProduct.id + '/', digitEtag)).status, 404);
  assert(!(await (await fetch(base + '/shop-sitemap.xml')).text()).includes(digitProduct.id));
  // A category with only drafts has no landing page and never answers 304.
  assert.equal(
    (await post({ revision: (await read()).revision, change: { action: 'category', name: 'Draft only' } })).status,
    200,
  );
  assert.equal(
    (
      await post({
        revision: (await read()).revision,
        change: { action: 'product', product: { ...galleryDraft, id: '', category: 'Draft only', images: [] } },
      })
    ).status,
    200,
  );
  const draftOnly = await fetch(base + '/shop/category/draft-only/', { headers: { 'if-none-match': '*' } });
  assert.equal(draftOnly.status, 404);
  assert.equal(draftOnly.headers.get('etag'), null);
  assert(!(await (await fetch(base + '/shop-sitemap.xml')).text()).includes('/shop/category/draft-only/'));
  // Upload thumbnails: validation, fallback for uploads without one, and
  // cleanup of both objects on delete.
  const uploadBytes = readFileSync('public/assets/img/shop/shop-1.webp');
  const postImage = (body, extra = {}, auth = headers) =>
    fetch(api, {
      method: 'POST',
      headers: { ...auth, origin: base, 'x-shop-admin': '1', 'content-type': 'image/webp', ...extra },
      body,
    });
  const loneUpload = await postImage(uploadBytes);
  assert.equal(loneUpload.status, 201);
  const loneSrc = (await loneUpload.json()).src;
  const loneId = loneSrc.split('/').pop().split('.')[0];
  // No thumbnail stored yet: card serving falls back to the full image.
  const fallback = await fetch(api + '?image=' + loneId + '&thumb', { headers });
  assert.equal(fallback.status, 200);
  assert.deepEqual(Buffer.from(await fallback.arrayBuffer()), uploadBytes);
  assert.equal((await postImage(thumbBytes, { 'x-shop-thumb': loneId }, {})).status, 403);
  assert.equal((await postImage(Buffer.from('not a webp'), { 'x-shop-thumb': loneId })).status, 400);
  assert.equal((await postImage(thumbBytes, { 'x-shop-thumb': '00000000-0000-4000-8000-000000000000' })).status, 404);
  assert.equal((await postImage(thumbBytes, { 'x-shop-thumb': '../../designs/evil' })).status, 400);
  assert.equal((await postImage(Buffer.alloc(256001), { 'x-shop-thumb': loneId })).status, 413);
  const savedThumb = await postImage(thumbBytes, { 'x-shop-thumb': loneId });
  assert.equal(savedThumb.status, 201);
  assert.equal((await savedThumb.json()).src, loneSrc.replace('.webp', '-sm.webp'));
  const servedThumb = await fetch(api + '?image=' + loneId + '&thumb', { headers });
  assert.deepEqual(Buffer.from(await servedThumb.arrayBuffer()), thumbBytes);
  assert.equal((await post({ revision: (await read()).revision, change: removeUpload(loneId) })).status, 200);
  assert.equal((await fetch(api + '?image=' + loneId, { headers })).status, 404);
  assert.equal((await fetch(api + '?image=' + loneId + '&thumb', { headers })).status, 404);
  // First-party conversion counter: strict beacon validation, WhatsApp and
  // enquiry beacons from the browser, totals only behind Access.
  const signal = (event, value) =>
    fetch(base + '/api/demand', {
      method: 'POST',
      headers: { origin: base, 'content-type': 'text/plain' },
      body: JSON.stringify({ signal: event, value }),
    });
  assert.equal((await signal('view', imported[0].id)).status, 204);
  assert.equal((await signal('sent', imported[0].id)).status, 400);
  assert.equal((await signal('view', 'unknown')).status, 400);
  for (const [action, id, status] of [
    ['save', imported[0].id, 204],
    ['save', 'missing', 400],
    ['chat-card', imported[0].id, 204],
    ['chat-board', '*', 400],
    ['chat-floating', '*', 204],
    ['chat-unknown', imported[0].id, 400],
    ['chat-card', draft.id, 400],
  ]) {
    assert.equal((await signal(action, id)).status, status, action);
  }
  assert.equal((await signal('landing', '/shop/category/walls/')).status, 204);
  assert.equal((await signal('landing', '/shop/category/sofas/')).status, 204);
  const conversion = base + '/api/conversion';
  const beacon = (body, origin = base, contentType = 'text/plain') =>
    fetch(conversion, {
      method: 'POST',
      headers: { ...(origin ? { origin } : {}), 'content-type': contentType },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  assert.equal((await fetch(conversion)).status, 405);
  assert.equal((await beacon({ entry: '/services/architectural-design', signal: 'visit' })).status, 204);
  assert.equal((await beacon({ entry: '/contact?private=1', signal: 'visit' })).status, 400);
  assert.equal((await beacon({ entry: '/', signal: 'visit', email: 'no' })).status, 400);
  assert.equal((await beacon({ event: 'phone', path: '/contact/' }, 'https://example.test')).status, 403);
  assert.equal((await beacon({ event: 'phone', path: '/contact/' }, null)).status, 403);
  assert.equal((await beacon({ event: 'purchase', path: '/contact/' })).status, 400);
  assert.equal((await beacon({ event: 'phone', path: '/contact/?ref=secret' })).status, 400);
  assert.equal((await beacon({ event: 'phone', path: '/admin/' })).status, 400);
  assert.equal((await beacon({ event: 'phone', path: 'https://example.test/' })).status, 400);
  assert.equal((await beacon({ event: 'phone', path: '/contact/', extra: 1 })).status, 400);
  assert.equal((await beacon('not json')).status, 400);
  assert.equal((await beacon({ event: 'phone', path: '/contact/' }, base, 'text/html')).status, 415);
  assert.equal((await beacon({ event: 'phone', path: '/contact/' })).status, 204);
  assert.equal((await beacon({ event: 'phone', path: '/contact' })).status, 204);
  assert.equal((await beacon({ event: 'category', path: '/shop/category/walls/' })).status, 204);
  await visitor.context().route('https://wa.me/**', (route) => route.abort());
  await visitor.goto(base + '/shop/1/');
  const nextPageEvent = () =>
    visitor.waitForRequest((req) => req.url() === conversion && req.method() === 'POST' && 'event' in req.postDataJSON());
  const whatsappBeacon = nextPageEvent();
  await visitor.locator('.whatsapp-cta').first().click();
  await visitor.locator('#chat-guide a').click();
  assert.deepEqual(JSON.parse((await whatsappBeacon).postData()), { event: 'whatsapp', path: '/shop/1/' });
  const enquiryBeacon = nextPageEvent();
  await visitor.evaluate(() => window.dispatchEvent(new CustomEvent('tia:conversion', { detail: 'enquiry' })));
  assert.deepEqual(JSON.parse((await enquiryBeacon).postData()), { event: 'enquiry', path: '/shop/1/' });
  const categoryBeacon = nextPageEvent();
  await visitor.goto(base + '/shop/category/walls/');
  assert.deepEqual(JSON.parse((await categoryBeacon).postData()), { event: 'category', path: '/shop/category/walls/' });
  const filterBeacon = nextPageEvent();
  await visitor.goto(base + '/shop/');
  await visitor.locator('.sidebar-list input[value="Bathroom"]').check();
  assert.deepEqual(JSON.parse((await filterBeacon).postData()), {
    event: 'category',
    path: '/shop/category/bathroom/',
  });
  // Keep all asserted paths above the top-ten cutoff even when other journeys add events.
  for (const [event, path] of [['whatsapp', '/shop/1/'], ['phone', '/contact/'], ['category', '/shop/category/walls/']]) {
    for (let i = 0; i < 4; i++) assert.equal((await beacon({ event, path })).status, 204);
  }
  await delay(300);
  const adminHtml = await (await fetch(base + '/admin/', { headers })).text();
  assert(adminHtml.includes('id="conversions"'));
  assert((await (await fetch(base + '/admin/?reference=' + leadId, { headers })).text()).includes(leadId));
  const leadPost = (date, auth = headers) =>
    fetch(api + '?lead', {
      method: 'POST',
      headers: { ...auth, origin: base, 'x-shop-admin': '1', 'content-type': 'application/json' },
      body: JSON.stringify({ reference: leadId, revision: 0, date, status: 'contacted' }),
    });
  assert.equal((await leadPost('', {})).status, 403);
  assert.equal((await leadPost('2027-02-31')).status, 400);
  assert.equal((await leadPost('2027-02-28')).status, 200);
  assert.equal((await leadPost('')).status, 409);
  assert((await (await fetch(base + '/admin/', { headers })).text()).includes('Enquiry contacted'));
  const hearts = visitor.locator('.shop-item button[data-save]:visible');
  await hearts.first().click();
  await hearts.nth(1).click();
  await visitor.locator('#quick-board').click();
  await visitor.locator('#toggle-board').click();
  assert(await visitor.locator('#board-contact').isHidden());
  await visitor.locator('#toggle-board').click();
  assert.equal(await visitor.locator('#board-items input:checked').count(), 2);
  await visitor.locator('#close-board').click();
  let catalogueRequests = 0;
  visitor.on('request', (req) => {
    if (req.url() === base + '/api/shop/catalogue?cards=1') catalogueRequests++;
  });
  await visitor.reload();
  await visitor.locator('#open-board').click();
  await visitor.locator('#board-items input').first().waitFor();
  assert.equal(await visitor.locator('#board-items input:checked').count(), 2);
  assert.equal(catalogueRequests, 1);
  assert.equal(await visitor.locator('link[as=fetch][href="/api/shop/catalogue?cards=1"]').count(), 1);
  assert(await visitor.evaluate(() => performance.getEntriesByName('shop-filters-ready').length > 0));
  const subtotal = await visitor.locator('#board-budget').innerText();
  await visitor.locator('#board-items select').first().selectOption('3');
  assert.notEqual(await visitor.locator('#board-budget').innerText(), subtotal);
  assert(await visitor.locator('#compare-hint').isVisible());
  await visitor.locator('#compare-board').click();
  await visitor.locator('#comparison table').waitFor();
  assert.equal(await visitor.locator('#comparison thead th').count(), 2);
  assert.match(await visitor.locator('#comparison').innerText(), /Dimensions/);
  const comparison = await visitor.locator('#board-url').inputValue();
  assert(comparison.includes('#compare=') && comparison.includes('qty=3,1'));
  await visitor.locator('#compare-board').click();
  const shared = await visitor.locator('#board-url').inputValue();
  assert(shared.startsWith(base + '/shop/#board='));
  await visitor.locator('#close-board').click();
  await visitor.goto(comparison);
  await visitor.locator('#comparison table').waitFor();
  assert.equal(await visitor.locator('#board-items select').first().inputValue(), '3');
  await visitor.locator('#comparison-quote').click();
  assert.equal(
    await visitor
      .locator('#quote [name=quantities]')
      .inputValue()
      .then((value) => value.split(',')[0]),
    '3',
  );
  assert.equal((await visitor.locator('#quote [name=designs]').inputValue()).split(',').length, 2);
  await visitor.keyboard.press('Escape');
  assert(await visitor.locator('#comparison table').isVisible());
  await visitor.locator('#close-board').click();
  await visitor.goto(shared);
  await visitor.getByText('Shared mood board', { exact: true }).waitFor();
  await visitor.locator('#board-items input').first().waitFor();
  const selected = await visitor
    .locator('#board-items input:checked')
    .evaluateAll((boxes) => boxes.map((box) => box.value));
  const boardText = new URL(await visitor.locator('#board-chat').getAttribute('href')).searchParams.get('text');
  assert(selected.every((id) => boardText.includes('TIA-' + id)));
  assert(boardText.includes('× 3'));
  await visitor.locator('#board-quote').click();
  assert.equal(await visitor.locator('#quote [name=designs]').inputValue(), selected.join(','));
  await visitor.keyboard.press('Escape');
  assert(await visitor.getByText('Shared mood board', { exact: true }).isVisible());
  await visitor.locator('#board-contact').click();
  await visitor.waitForURL('**/contact/?designs=**');
  await visitor.waitForFunction(() => document.querySelector('#contact-chat')?.href.includes('TIA-'));
  assert.equal(await visitor.locator('#enquiry input[name=designs]').inputValue(), selected.join(','));
  const contactDraft = new URL(await visitor.locator('#contact-chat').getAttribute('href')).searchParams.get('text');
  const contactMessage = await visitor.locator('#enquiry-message').inputValue();
  selected.forEach((id, index) => {
    const line = 'TIA-' + id + ' × ' + (index === 0 ? 3 : 1);
    assert(!contactMessage && contactDraft.includes(line));
  });
  assert(adminHtml.includes('Design demand') && adminHtml.includes('Relative views'));
  assert(adminHtml.includes('WhatsApp click'));
  assert(adminHtml.includes('Enquiry submitted'));
  assert(adminHtml.includes('Category view'));
  assert(adminHtml.includes('<td>/shop/category/walls</td>'));
  assert(adminHtml.includes('<td>/contact</td>'));
  assert(adminHtml.includes('<td>/shop/1</td>'));
  assert.equal((await fetch(base + '/admin/')).status, 403);
  await page.goto(base + '/admin/');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.match(await page.locator('#sales').innerText(), /Sales activity/);
  await page.locator('#sales details').filter({ hasText: 'Most saved' }).locator('summary').click();
  assert((await page.locator('#sales').innerText()).includes(imported[0].name));
  await page.locator('#conversion-report > summary').click();
  const discoveryReport = page.locator('#completed-discovery');
  await discoveryReport.locator('summary').press('Enter');
  const periods = discoveryReport.locator('section');
  assert.equal(await periods.count(), 2);
  assert((await periods.first().innerText()).includes('4 empty submissions · 2 later matches (50.0%) · 2 alternative openings'));
  assert.match(await periods.first().innerText(), /\/spaces\/villas\s+7 entries/);
  assert.match(await periods.last().innerText(), /\/spaces\/\*\s+3 entries/);
  assert(await discoveryReport.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await page
    .locator('#conversion-report')
    .getByText('/services/architectural-design', { exact: true })
    .first()
    .waitFor();
  await page
    .locator('#conversion-report')
    .getByText(/Lead sources/)
    .click();
  await page.locator('#conversion-report').getByText('Website form', { exact: true }).waitFor();
  assert(await page.locator('#conversion-report').evaluate((el) => el.scrollWidth <= el.clientWidth));
  await page.locator('#conversion-report > summary').click();
  assert(await page.locator('#sales').evaluate((el) => el.scrollWidth <= el.clientWidth));
  const leads = page.locator('#leads');
  assert.match(await page.locator('.demand .leaders').innerText(), /Walls · 1 sent/);
  assert.equal(await leads.locator('dl dd').count(), 5);
  const missing = await leads.locator('.missing-receipts').innerText();
  assert(missing.includes(missingId) && !missing.includes(leadId));
  assert.match(await leads.locator('.periods').innerText(), /1 won of 2 received .50.0%/);
  assert.match(await leads.locator('.periods').innerText(), /0 won of 1 received .0.0%/);
  assert(await leads.evaluate((el) => el.scrollWidth <= el.clientWidth));
  const apply = async (reference, status, follow) => {
    await leads.locator('.filters [name=reference]').fill(reference);
    await leads.locator('.filters [name=status]').selectOption(status);
    await leads.locator('.filters [name=follow]').selectOption(follow);
    await leads.getByText('Apply filters').click();
    await page.waitForURL(
      (url) =>
        url.searchParams.get('reference') === reference &&
        url.searchParams.get('status') === status &&
        url.searchParams.get('follow') === follow,
    );
  };
  const reconciliation = page.locator('#enquiry-reconciliation');
  const assertReportOpen = async () => {
    await page.waitForFunction(
      () =>
        document.querySelector('#enquiry-reconciliation')?.open &&
        document.activeElement === document.querySelector('#enquiry-reconciliation summary'),
    );
    assert(await reconciliation.evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.equal(await reconciliation.locator('thead th[scope=col]:visible').count(), 3);
    assert.equal(await reconciliation.locator('thead time').count(), 4);
    assert.equal(await reconciliation.locator('tbody th[scope=row]').count(), 8);
    assert.match(await reconciliation.locator('.coverage').innerText(), /Limited coverage/);
    assert.equal(await reconciliation.locator('tbody tr').nth(1).locator('td').first().innerText(), '2');
  };
  assert.equal((await fetch(base + '/admin/?receipt=missing')).status, 403);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(base + '/admin/#enquiry-reconciliation');
    await assertReportOpen();
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !document.querySelector('#enquiry-reconciliation').open);
    if (width === 390) await page.locator('#show-nav').click();
    await page.locator('nav a[href="#enquiry-reconciliation"]').press('Enter');
    await assertReportOpen();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: '.astro/phase14-report' + width + '.png' });
    await reconciliation.getByText('Find leads without receipts').click();
    await page.waitForURL('**/?receipt=missing#lead-filters');
    await page.waitForFunction(() => {
      const bounds = document.querySelector('#lead-filters').getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom < innerHeight / 2;
    });
    assert.equal(await leads.locator('summary').count(), 3);
    await page.screenshot({ path: '.astro/phase14-leads' + width + '.png' });
    assert.match(await leads.locator('summary').first().innerText(), /today-case/);
    await page.locator('#lead-filters a').press('Enter');
    await assertReportOpen();
    assert.equal(new URL(page.url()).searchParams.get('receipt'), 'missing');
    await page.goto(base + '/admin/');
  }
  await page.locator('#show-nav').click();
  await page.locator('nav a[href="#enquiry-reconciliation"]').press('Enter');
  await assertReportOpen();
  const totalsBeforeFilter = await reconciliation.innerText();
  assert.match(totalsBeforeFilter, /Acceptance receipts/i);
  await apply('LATE', 'new', 'overdue');
  await page.locator('#lead-filters a').press('Enter');
  await assertReportOpen();
  assert.equal(await reconciliation.innerText(), totalsBeforeFilter);
  assert.equal(await leads.locator('summary').count(), 25);
  await leads.getByText('Next enquiries').click();
  await page.waitForURL(/leads=2/);
  assert.equal(await leads.locator('summary').count(), 1);
  assert.equal(new URL(page.url()).searchParams.get('follow'), 'overdue');
  await apply('', 'new', 'today');
  assert.match(await leads.locator('summary').innerText(), /today-case/);
  await apply('', 'new', 'upcoming');
  assert.match(await leads.locator('summary').innerText(), /future-case/);
  await apply('aaaa0000', '', '');
  await page.locator('#leads summary').first().click();
  assert.equal(await leads.locator('a[href="/services/residential-interior-design/"]').count(), 1);
  await page.locator('#leads details select').first().selectOption('confirmed');
  await page.locator('#leads details select[name="quotation"]').first().selectOption('accepted');
  await leads.locator('[name=owner]').fill('North studio');
  await leads.locator('[name=value]').last().fill('12000');
  await leads.locator('[name=closing]').fill('2099-01-05');
  await leads.locator('[name=probability]').fill('50');
  await page.getByRole('button', { name: 'Update enquiry' }).first().click();
  await page.locator('#leads summary').filter({ hasText: 'confirmed' }).first().waitFor();
  assert.match(await leads.locator('summary').first().innerText(), /accepted/);
  assert.match(await leads.locator('.forecast').innerText(),/6,000/);
  assert.match(await leads.locator('summary').first().innerText(),/North studio/);
  assert.match(await leads.locator('ol').first().textContent(),/Pipeline saved/);
  const manualId = crypto.randomUUID();
  const leadChange = (body, auth = headers) =>
    fetch(api + '?lead', {
      method: 'POST',
      headers: { ...auth, origin: base, 'x-shop-admin': '1', 'content-type': 'application/json' },
      body: JSON.stringify({ reference: manualId, date: '', ...body }),
    });
  const create = { create: true, design: 'TIA-' + imported[0].id, value: '25000.50' };
  assert.equal((await leadChange(create, {})).status, 403);
  assert.equal((await leadChange({ ...create, design: 'not-published' })).status, 400);
  assert.equal((await leadChange({ ...create, value: '-10' })).status, 400);
  assert.equal((await leadChange(create)).status, 200);
  assert.equal((await leadChange(create)).status, 409);
  const quoted = { revision: 0, status: 'contacted', quotation: 'sent', value: '25000.50' };
  assert.equal((await leadChange({ ...quoted, reason: 'arbitrary text' })).status, 400);
  assert.equal((await leadChange(quoted)).status, 200);
  assert.equal((await leadChange(quoted)).status, 409);
  await page.goto(base + '/admin/?source=whatsapp&quote=outstanding');
  assert.equal(await leads.locator('summary').count(), 1);
  assert((await leads.innerText()).includes(manualId));
  await page.locator('#monthly-pipeline summary').click();
  assert.match(await page.locator('#monthly-pipeline').innerText(), /25,000.5/);
  assert.match(await page.locator('.demand .leaders').innerText(), /Walls · 1 sent/);
  assert.equal((await leadChange({ ...quoted, revision: 1, status: 'closed', reason: 'budget' })).status, 200);
  await page.reload();
  assert.equal(await leads.locator('summary').count(), 0);
  await page.goto(base + '/admin/?reference=' + manualId);
  assert.match(await leads.locator('summary').innerText(), /Lost · budget/);
  const recovery = { recover: true, reference: missingId };
  assert.equal((await leadChange(recovery, {})).status, 403);
  assert.equal((await leadChange({ recover: true })).status, 409);
  assert.equal((await leadChange({ recover: true, reference: leadId })).status, 409);
  const recover = leads.getByRole('button', { name: 'Recover form ' + missingId });
  await page.setViewportSize({ width: 1440, height: 1000 });
  assert(await leads.evaluate((el) => el.scrollWidth <= el.clientWidth));
  page.once('dialog', (dialog) => dialog.dismiss());
  await recover.click();
  assert(await recover.isVisible());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/admin/api?lead', (route) => route.fulfill({ status: 503 }), { times: 1 });
  page.once('dialog', (dialog) => dialog.accept());
  await recover.click();
  await leads.getByText(/Unable to recover/).waitFor();
  assert(await leads.evaluate((el) => el.scrollWidth <= el.clientWidth));
  page.once('dialog', (dialog) => dialog.accept());
  await recover.click();
  await page.waitForURL('**/?reference=' + missingId + '#leads');
  assert.equal(await leads.locator('.missing-receipts').count(), 0);
  assert.match(await leads.locator('summary').innerText(), /2024-01-02.*new.*Form/s);
  assert.equal((await leadChange(recovery)).status, 409);
  const [database] = globSync('v3/d1/**/*.sqlite', { cwd: db }).filter((file) => !file.endsWith('metadata.sqlite'));
  const check = new DatabaseSync(resolve(db, database), { readOnly: true });
  try {
    assert.equal(check.prepare('SELECT designs FROM enquiries WHERE reference=?').get(missingId).designs, '[]');
    assert.equal(
      check.prepare("SELECT sum(count) AS n FROM design_demand WHERE day='2024-01-02' AND event='sent'").get().n,
      1,
    );
  } finally {
    check.close();
  }
  console.log('Form recovery passed with original date, access checks and one demand increment.');
  const fixture = new DatabaseSync(resolve(db, database));
  try {
    fixture.exec(`WITH RECURSIVE ids(n) AS (SELECT 100 UNION ALL SELECT n+1 FROM ids WHERE n<125)
      INSERT INTO accepted_forms SELECT 'receipt-'||n,'2024-01-01' FROM ids;
      INSERT INTO form_reservations(reference,state) VALUES ('check-a','uncertain'),('check-b','uncertain'),('check-c','uncertain');`);
  } finally {
    fixture.close();
  }
  await page.goto(base + '/admin/?status=new#leads');
  await leads.getByText(/Urgent review/).waitFor();
  assert.equal(await leads.locator('[data-recover]').count(), 25);
  await leads.getByText('Next receipts').click();
  await leads.getByText('Previous receipts').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('status'), 'new');
  assert.equal(await leads.locator('[data-recover]').count(), 1);
  assert.equal(await leads.locator('[data-recover]').getAttribute('data-reference'), 'receipt-100');
  await leads.getByText('Previous receipts').click();
  await leads.getByText('Next receipts').waitFor();
  assert.equal(new URL(page.url()).hash, '#accepted-forms');
  console.log('Recovery pagination and urgent delivery alert passed.');
  await checkCrm(page, base, headers);
  await checkStudio(page, base, headers);
  assert.deepEqual(errors, []);
  console.log(
    'Shop test passed: private access, stale writes, mobile navigation, categories, image upload, protected deletion, draft isolation and deletion, publication, search, details, enquiry and conversion counting.',
  );
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill();
    await Promise.race([new Promise((resolve) => server.once('exit', resolve)), delay(2000)]);
  }
  rmSync(db, { recursive: true, force: true, maxRetries: 5 });
}
