import assert from 'node:assert/strict';

export async function checkPortfolioLabels(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  await page.route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
  const labels = new Set();
  const projects = new Map();
  for (const [hub, count] of [
    ['/portfolio/', 6],
    ['/portfolio-2/', 6],
    ['/portfolio-3/', 4],
  ]) {
    await page.goto(base + hub);
    const links = page.locator('#projects article a');
    assert.equal(await links.count(), count, hub);
    for (const link of await links.all()) {
      const label = (await link.locator('h2').innerText()).replace('↗', '').trim().replace(/\s+/g, ' ');
      const href = await link.getAttribute('href');
      assert(!labels.has(label.toLowerCase()), 'Repeated project label: ' + label);
      labels.add(label.toLowerCase());
      const namedLink = page.getByRole('link', { name: label });
      assert.equal(await namedLink.count(), 1, label);
      assert.equal(await namedLink.getAttribute('href'), href);
      assert(!projects.has(href), href);
      projects.set(href, await link.locator('.project-name').textContent());
    }
  }
  projects.set('/portfolio-details/', null);
  assert.equal(projects.size, 17);
  for (const [path, title] of projects) {
    const response = await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200, path);
    assert.equal(new URL(page.url()).pathname, path);
    const heading = (await page.locator('h1').textContent()).trim();
    if (title) assert.equal(heading, title.trim(), path);
    const enquiries = page.locator('main a[href*="studio="][href*="topic="]');
    assert(await enquiries.count(), path);
    for (const link of await enquiries.all()) {
      const params = new URL(await link.getAttribute('href'), base).searchParams;
      assert.equal(params.get('topic'), heading, path);
      assert.equal(params.get('studio'), path, path);
    }
  }
  await page.goto(base + '/about/');
  assert.equal(await page.locator('main a[href="/about/"]').count(), 0);
  assert.equal(await page.locator('.history-item').count(), 1);
  await page.close();
}
