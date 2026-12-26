import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coverAudit } from './cover-audit.mjs';

export async function checkBlog(browser, base, headers) {
  const api = base + '/admin/blog-api';
  for (const path of ['/admin/blog/', '/admin/blog-api']) assert.equal((await fetch(base + path)).status, 403);
  const read = async () => (await fetch(api, { headers })).json();
  const post = (entry, origin = base) =>
    fetch(api, {
      method: 'POST',
      headers: { ...headers, origin, 'Content-Type': 'application/json', 'x-blog-admin': '1' },
      body: JSON.stringify(entry),
    });
  const entries = await read();
  assert.equal(entries.length, 15);
  for (const { slug, data } of entries) {
    const original = JSON.parse(readFileSync('src/content/blog/' + slug + '.json'));
    assert.equal(data.title, original.title);
    assert.deepEqual(data.sections, original.sections);
    const page = await fetch(base + '/blog/' + slug + '/');
    assert.equal(page.status, 200, slug);
    assert((await page.text()).includes(data.title));
  }
  for (const view of ['grid', 'list', 'standard']) {
    const page = await fetch(base + '/blog-' + view + '/2/');
    assert.equal(page.status, 200);
    assert((await page.text()).includes(entries.at(-1).data.title));
    assert.equal((await fetch(base + '/blog-' + view + '/3/')).status, 404);
  }
  const manifest = JSON.parse(readFileSync('src/lib/blog/originals.json'));
  for (const [file, source] of Object.entries(manifest)) {
    const res = await fetch(base + '/api/blog-media/' + file);
    assert.equal(res.headers.get('x-blog-storage'), 'r2', file);
    assert(Buffer.from(await res.arrayBuffer()).equals(readFileSync('public' + source)), file);
  }
  assert.equal((await post(entries[0], 'https://other.test')).status, 403);
  const finishAudit = process.env.COVER_AUDIT && (await coverAudit(browser, base, read, post, process.env.COVER_AUDIT));
  const admin = await browser.newPage({ extraHTTPHeaders: headers });
  admin.setDefaultTimeout(7000);
  admin.on('pageerror', (e) => console.error(e.message));
  // The Worker must preserve Astro candidates only while the compiled cover matches.
  const teasers = await browser.newPage({ javaScriptEnabled: false });
  const checkCovers = async (route, upload) => {
    await teasers.goto(base + route, { waitUntil: 'domcontentloaded' });
    const cards = teasers.locator('.blog-section .post-card');
    const first = cards.first().locator('.post-thumb img');
    assert(await cards.count(), route);
    if (upload) {
      assert.equal(await first.getAttribute('src'), upload, route);
      assert.equal(await first.getAttribute('srcset'), null, route);
      assert.equal(await first.getAttribute('sizes'), null, route);
      const moved = cards.nth(1).locator('.post-thumb img');
      assert.match(await moved.getAttribute('srcset'), /320w/);
      assert.match(await moved.getAttribute('sizes'), /767px/);
      assert.equal(await cards.nth(1).locator('.title a').getAttribute('href'), '/blog/' + entries[0].slug + '/');
    } else {
      assert(
        await cards.evaluateAll((nodes) =>
          nodes.every((node) => {
            const img = node.querySelector('.post-thumb img');
            return img?.srcset.includes('320w') && img.sizes && !img.hasAttribute('data-cover');
          }),
        ),
        route,
      );
    }
    await first.scrollIntoViewIfNeeded();
    await first.evaluate((img) => img.decode());
  };
  for (const route of [
    '/',
    '/spaces/apartments/',
    '/spaces/villas/',
    '/spaces/offices-workspaces/',
    '/spaces/hotels-resorts/',
  ]) {
    await checkCovers(route);
  }
  await admin.goto(base + '/admin/blog/');
  await admin.locator('#articles button').first().click();
  await admin.locator('[name=title]').fill('Edited original');
  await admin.getByText('Save article').click();
  await admin.getByText('Article published.').waitFor();
  assert.equal((await post(entries[0])).status, 409);
  await checkCovers('/');
  assert.equal(await teasers.locator('.blog-section .post-thumb img').first().getAttribute('alt'), 'Edited original');
  await admin.click('#new');
  await admin.fill('[name=title]', 'Local journal test');
  await admin.fill('[name=category]', 'Test rooms');
  await admin.fill('[name=date]', '2026-05-10');
  await admin.fill('[name=tags]', 'Test label');
  await admin.fill('[name=excerpt]', 'Local excerpt');
  await admin.fill('[name=intro]', 'Private introduction');
  await admin.click('#add');
  await admin.fill('fieldset input', 'Materials');
  await admin.fill('fieldset textarea', 'Linen and oak');
  await admin.locator('#covers input').first().setInputFiles('public/assets/img/shop/shop-2.webp');
  await admin.getByText('Uploaded.', { exact: false }).waitFor();
  await admin.click('[type=submit]');
  await admin.getByText('Draft saved.').waitFor();
  const draft = (await read()).find((p) => p.slug === 'local-journal-test');
  assert(draft);
  const path = '/blog/' + draft.slug + '/';
  for (const url of [path, draft.data.image]) assert.equal((await fetch(base + url)).status, 404);
  await admin.fill('[name=date]', '2099-12-31');
  await admin.selectOption('[name=status]', 'published');
  await admin.click('[type=submit]');
  await admin.getByText('Scheduled for 2099-12-31 UTC.').waitFor();
  for (const url of [path, draft.data.image]) assert.equal((await fetch(base + url)).status, 404);
  await admin.fill('[name=date]', '2026-05-10');
  await admin.click('[type=submit]');
  await admin.getByText('Article published.').waitFor();
  assert.equal((await fetch(base + draft.data.image)).status, 200);
  await checkCovers('/', draft.data.image);
  await checkCovers('/spaces/apartments/', draft.data.image);
  if (finishAudit) await finishAudit();
  await teasers.close();
  for (const url of [
    path,
    '/blog-grid/',
    '/blog-standard/',
    '/blog-list/',
    '/blog/category/test-rooms/',
    '/blog/tag/test-label/',
    '/search/',
    '/',
    '/spaces/apartments/',
    '/blog-sitemap.xml',
  ]) {
    const res = await fetch(base + url);
    assert.equal(res.status, 200, url);
    assert((await res.text()).includes(url === '/blog-sitemap.xml' ? path : draft.data.title), url);
  }
  await admin.setViewportSize({ width: 390, height: 844 });
  assert(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await admin.screenshot({ path: '.astro/blog-admin-mobile.png' });
  await admin.setViewportSize({ width: 1440, height: 950 });
  await admin.evaluate(() => window.scrollTo(0, 0));
  await admin.screenshot({ path: '.astro/blog-admin.png' });
  await admin.selectOption('[name=status]', 'draft');
  await admin.click('[type=submit]');
  await admin.getByText('Draft saved.').waitFor();
  assert.equal((await fetch(base + draft.data.image)).status, 404);
  await admin.close();
  // Shop linking: retagging an article to a shop category/group surfaces
  // the related-designs block on its public page.
  const fresh = (await read()).find((p) => p.slug === entries[0].slug);
  const edited = { ...fresh, data: { ...fresh.data, category: 'Bathroom', tags: ['Bathroom Vanity'] } };
  assert.equal((await post(edited)).status, 200);
  const linked = await (await fetch(base + '/blog/' + fresh.slug + '/')).text();
  assert(linked.includes('related-designs'));
  assert(linked.includes('href="/shop/category/bathroom/bathroom-vanity/"'));
  assert(linked.includes('/shop/p/'));
  const curate = async (recommendations, picks = []) => {
    const current = (await read()).find((p) => p.slug === fresh.slug);
    return post({ ...current, data: { ...current.data, recommendations, picks } });
  };
  assert.equal((await curate('manual', ['missing-design'])).status, 400);
  assert.equal((await curate('manual', ['1'])).status, 200);
  assert((await (await fetch(base + '/blog/' + fresh.slug + '/')).text()).includes('Selected designs'));
  assert.equal((await curate('off')).status, 200);
  assert(!(await (await fetch(base + '/blog/' + fresh.slug + '/')).text()).includes('id="related-designs-title"'));
  console.log(
    'Blog migration, private editing, uploads, conflicts, publication, search, teasers and archive checks passed.',
  );
}
