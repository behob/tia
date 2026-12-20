import assert from 'node:assert/strict';

export async function checkStudio(page, base, headers) {
  const api = base + '/admin/studio-api';
  const editor = base + '/admin/studio/';
  assert.equal((await fetch(editor)).status, 403);
  assert.equal((await fetch(api, { method: 'POST' })).status, 403);
  const sitemap = await (await fetch(base + '/studio-sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert.equal(new Set(paths).size, 34);
  const titles = new Set(),
    descriptions = new Set();
  const media = new Set();
  for (const path of paths) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, path);
    assert(html.includes('href="https://tiadecors.com' + path + '"'), path);
    for (const match of html.matchAll(/<img\b[^>]*?\ssrc="(\/[^"]+)"/g)) media.add(match[1]);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const kind = /^\/(service|portfolio)(-[23])?\/$/.test(path)
      ? 'ItemList'
      : path.startsWith('/service')
        ? 'Service'
        : 'CreativeWork';
    assert(
      schema.some((s) => s['@type'] === kind),
      path,
    );
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/<meta name="description" content="([^"]+)"/)[1]);
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
  for (const src of media) {
    const res = await fetch(base + src, { method: 'HEAD' });
    assert.equal(res.status, 200, src);
    assert.match(res.headers.get('content-type'), /^image\//, src);
  }
  for (const path of ['/services/unknown/', '/portfolio/unknown/'])
    assert.equal((await fetch(base + path)).status, 404);
  const form = page.locator('form');
  const open = async (path) => {
    const result = await page.goto(editor + '?page=' + encodeURIComponent(path));
    assert.equal(result.status(), 200);
    assert.match(result.headers()['cache-control'], /no-store/);
    assert.equal(await page.locator('nav a').count(), paths.length);
    assert.equal(await form.locator('[name=path]').inputValue(), path);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Editor overflow');
  };
  async function publish() {
    const response = page.waitForResponse((res) => res.url() === api);
    await form.locator('button').click();
    const saved = await response;
    assert.equal(saved.status(), 200);
    await page.getByText('Published', { exact: true }).waitFor();
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  const service = '/services/architectural-design/';
  await open(service);
  const png = await page.locator('header').screenshot();
  await form.locator('[name=title]').fill('Studio check service');
  await form.locator('[name=seoTitle]').fill('Service SEO check');
  await form.locator('[name=answer0]').fill('A safe </script> test.');
  await form.locator('[name=heroImage]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
  await publish();
  const photo = base + (await form.locator('.image img').first().getAttribute('src'));
  assert(photo.includes('/api/studio-image?'));
  assert.equal((await fetch(photo)).headers.get('content-type'), 'image/webp');
  const publicHtml = await (await fetch(base + service)).text();
  assert(publicHtml.includes('<title>Service SEO check</title>'));
  assert(publicHtml.includes('Studio check service'));
  assert(!publicHtml.includes('A safe </script>'));
  for (const path of ['/service/', '/search/', '/services/residential-interior-design/'])
    assert((await (await fetch(base + path)).text()).includes('Studio check service'), path);
  const data = new FormData();
  data.set('path', service);
  data.set('revision', '0');
  const post = (origin) =>
    fetch(api, { method: 'POST', headers: { ...headers, origin, 'x-studio-admin': '1' }, body: data });
  assert.equal((await post('https://example.test')).status, 403);
  assert.equal((await post(base)).status, 409);
  data.set('revision', '1');
  assert.equal((await post(base)).status, 400);
  await form.locator('[name=restore-heroImage]').check();
  await publish();
  assert.equal((await fetch(photo)).status, 404);
  await page.setViewportSize({ width: 390, height: 844 });
  const project = '/portfolio/coastal-harmony-home-commercial-2/';
  await open(project);
  await form.locator('[name=title]').fill('Studio check project');
  await form.locator('[name=location]').fill('Example location');
  await publish();
  for (const path of [project, '/portfolio-2/', '/search/'])
    assert((await (await fetch(base + path)).text()).includes('Studio check project'), path);
  await open('/portfolio-2/');
  await form.locator('[name=summary]').fill('Studio check introduction');
  await publish();
  assert((await (await fetch(base + '/portfolio-2/')).text()).includes('Studio check introduction'));
  console.log('Studio editing, media, access, sitemap, 34 public routes and search passed.');
}
