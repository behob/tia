import assert from 'node:assert/strict';

export async function checkFeeds(base) {
  const owners = new Map();
  for (const file of ['sitemap-0', 'studio-sitemap', 'shop-sitemap', 'blog-sitemap']) {
    const response = await fetch(base + '/' + file + '.xml');
    assert.equal(response.status, 200, file);
    const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)];
    assert(urls.length, file);
    for (const [, location] of urls) {
      const url = new URL(location);
      assert.equal(url.origin, 'https://tiadecors.com');
      assert(!url.search && !url.hash);
      assert(!owners.has(url.pathname), url.pathname + ' repeated by ' + owners.get(url.pathname) + ' and ' + file);
      owners.set(url.pathname, file);
    }
  }
  for (const prefix of ['service', 'portfolio']) {
    for (const suffix of ['', '-2', '-3', '-details']) {
      assert.equal(owners.get('/' + prefix + suffix + '/'), 'studio-sitemap');
    }
  }
  assert.equal(owners.get('/blog-grid/'), 'blog-sitemap');
  for (const path of ['/shop/', '/shop-details/', ...[1, 3, 4, 5, 6, 7, 8, 9].map((n) => '/shop/' + n + '/')]) {
    assert.equal(owners.get(path), 'shop-sitemap', path);
  }
  for (const slug of ['kids-bedroom', 'staircase']) {
    const parent = '/shop/category/' + slug + '/';
    const titles = new Set();
    for (const path of [parent, parent + slug + '/']) {
      assert.equal(owners.get(path), 'shop-sitemap');
      const response = await fetch(base + path, { redirect: 'manual' });
      assert.equal(response.status, 200);
      const html = await response.text();
      assert(html.includes('rel="canonical" href="https://tiadecors.com' + path + '"'));
      const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
      assert(title, path);
      titles.add(title);
    }
    assert.equal(titles.size, 2, slug);
  }
  return owners;
}

export async function checkOpenings(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.route('**/api/mail', (route) => route.abort());
  await page.route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [path, topic] of [
      ['/pricing/', 'plan inclusions and a project quote'],
      ['/about/', 'a project with the TIA design studio'],
      ['/portfolio/', 'Residential interior design'],
      ['/portfolio-2/', 'Commercial interior design'],
      ['/portfolio-3/', 'Hospitality interior design'],
      ['/service/', null],
    ]) {
      await page.goto(base + path);
      await page.evaluate(() => document.fonts.ready);
      const action = page.locator('[data-opening-action]').first();
      const box = await action.boundingBox();
      assert(
        box && box.y >= 0 && box.y + box.height <= height && box.x >= 0 && box.x + box.width <= width,
        width + path,
      );
      await action.focus();
      await page.keyboard.press('Enter');
      if (topic) {
        await page.waitForURL('**/contact/**#enquiry');
        assert.equal(new URL(page.url()).searchParams.get('topic'), topic);
        await page.waitForFunction((text) => document.querySelector('#enquiry-message')?.value.includes(text), topic);
      } else {
        await page.waitForURL(base + '/services/residential-interior-design/');
      }
    }
  }
  await page.close();
}
