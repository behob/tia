import assert from 'node:assert/strict';
import { checkStudioRelease } from '../studio-release.mjs';

export async function checkStudio(page, base, headers) {
  await checkStudioRelease((path) => fetch(base + path, { redirect: 'manual' }), 'staging');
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
  const planningQuestions = new Set();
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
    if (path.startsWith('/services/')) {
      const question = html.match(/id="headingOne"[\s\S]*?<button[^>]*>([^<]+)/)?.[1].trim();
      assert(question, path);
      planningQuestions.add(question);
    }
    if (kind !== 'ItemList') {
      const links = [...html.matchAll(/href="(\/contact\/\?topic=[^"]*#enquiry)"/g)];
      assert(links.length >= (kind === 'Service' ? 3 : 1), path);
      for (const [, link] of links) {
        assert.equal(new URL(link.replaceAll('&amp;', '&'), base).searchParams.get('studio'), path);
      }
    }
    if (kind === 'CreativeWork') assert(html.includes('Explore similar work') && html.includes('Room sizes'), path);
    assert(
      schema.some((s) => s['@type'] === kind),
      path,
    );
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/<meta name="description" content="([^"]+)"/)[1]);
  }
  assert.equal(titles.size, paths.length);
  assert.equal(planningQuestions.size, 10);
  assert.equal(descriptions.size, paths.length);
  for (const src of media) {
    const res = await fetch(base + src, { method: 'HEAD' });
    assert.equal(res.status, 200, src);
    assert.match(res.headers.get('content-type'), /^image\//, src);
  }
  for (const path of ['/services/unknown/', '/portfolio/unknown/'])
    assert.equal((await fetch(base + path)).status, 404);
  const form = page.locator('#editor');
  const noOverflow = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + page.url());
  const snapshot = async (name) => page.screenshot({ path: '.astro/studio-' + name + '.jpg' });
  for (const [group, total, category] of [
    ['services', 11, 'Interior design services'],
    ['portfolio', 17, 'Commercial'],
  ]) {
    const route = base + '/admin/' + group + '/';
    assert.equal((await fetch(route)).status, 403);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(route);
      assert.equal(response.status(), 200);
      assert.match(response.headers()['cache-control'], /no-store/);
      await noOverflow();
      const cards = page.locator('[data-categories]:visible');
      assert.equal(await cards.count(), total);
      assert.equal(await page.locator('.listings article').count(), 3);
      await page
        .locator('.cover img')
        .first()
        .evaluate((img) => img.decode());
      await snapshot(group + '-' + width);
      await page.locator('#category').selectOption(category);
      assert((await cards.count()) > 0 && (await cards.count()) < total);
      await page.locator('#find').fill('no-match-zzz');
      assert.equal(await cards.count(), 0);
      await page.locator('#find').fill('');
      await cards.first().locator('.actions a').first().click();
      await form.waitFor();
      await noOverflow();
    }
  }
  const open = async (path) => {
    const result = await page.goto(editor + '?page=' + encodeURIComponent(path));
    assert.equal(result.status(), 200);
    assert.match(result.headers()['cache-control'], /no-store/);
    assert.equal(new URL(page.url()).pathname, path.startsWith('/service') ? '/admin/services/' : '/admin/portfolio/');
    assert.equal(await form.locator('.preview').count(), 0);
    assert(await form.locator('[name=seoTitle]').isHidden());
    assert.equal(await form.locator('[name=path]').inputValue(), path);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Editor overflow');
  };
  async function publish() {
    const response = page.waitForResponse(
      (res) => res.url() === api && !res.request().postDataBuffer()?.includes(Buffer.from('name="action"')),
    );
    page.once('dialog', (dialog) => dialog.accept());
    await form.locator('[type=submit]').click();
    const saved = await response;
    assert.equal(saved.status(), 200);
    await page.getByText('Published', { exact: true }).waitFor();
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  const service = '/services/architectural-design/';
  await open(service);
  const png = await page.locator('header').screenshot();
  await form.locator('[name=title]').fill('Studio check service');
  await form.getByText('Advanced settings', { exact: true }).first().click();
  await form.locator('[name=seoTitle]').fill('Service SEO check');
  await form.locator('[name=answer0]').fill('A safe </script> test.');
  await page.evaluate(() => {
    const create = URL.createObjectURL;
    window.__previewTypes = new Map();
    URL.createObjectURL = (blob) => {
      const url = create.call(URL, blob);
      window.__previewTypes.set(url, blob.type);
      return url;
    };
  });
  await form.locator('[name=heroImage]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
  const checkPreview = async (selector, count) => {
    await page.waitForFunction(
      ({ selector, count }) => {
        const images = [...document.querySelectorAll(selector)];
        return (
          images.length === count &&
          images.every((img) => img.src.startsWith('blob:') && img.complete && img.naturalWidth > 0)
        );
      },
      { selector, count },
    );
    assert.deepEqual(
      await page
        .locator(selector)
        .evaluateAll(async (images) => images.map((img) => window.__previewTypes.get(img.src))),
      Array(count).fill('image/webp'),
    );
  };
  await checkPreview('.image:has([name=heroImage]) img', 1);
  await form.locator('[name=process]').fill('First consultation\nReview drawings');
  await form.locator('[name=included]').fill('Example scope');
  await form.locator('[name=chatIntro]').fill('Example service question');
  await form.locator('summary').filter({ hasText: 'Related projects' }).click();
  await form.locator('[name=related]').first().check();
  const file = { name: 'sample.png', mimeType: 'image/png', buffer: png };
  const photos = form.locator('.photo');
  await form.locator('#files').setInputFiles(Array(7).fill(file));
  assert.equal(await photos.count(), 0);
  await form.locator('#files').setInputFiles([file, file]);
  await checkPreview('.photo img', 2);
  await photos.nth(0).locator('.alt').fill('First design');
  await photos.nth(1).locator('.alt').fill('Second design');
  await photos.nth(1).locator('.caption').fill('Caption & details');
  await photos.nth(1).locator('[data-move="-1"]').click();
  assert.equal(await photos.first().locator('.alt').inputValue(), 'Second design');
  await form.locator('#preview').click();
  assert.match(await page.locator('#review').innerText(), /Example scope/);
  assert(!(await page.locator('#review').innerText()).includes('Service SEO check'));
  await page.keyboard.press('Escape');
  page.once('dialog', (dialog) => dialog.dismiss());
  await form.locator('[type=submit]').click();
  assert.equal(await form.locator('[name=revision]').inputValue(), '0');
  // Stop the final publish once. An interrupted upload must stay private and be retryable.
  const interrupt = (route) =>
    route.request().postDataBuffer()?.includes(Buffer.from('name="action"'))
      ? route.continue()
      : route.fulfill({ status: 503, json: { error: 'Simulated publish failure' } });
  await page.route(api, interrupt);
  page.once('dialog', (dialog) => dialog.accept());
  await form.locator('[type=submit]').click();
  await form.getByText('Simulated publish failure').waitFor();
  await page.unroute(api, interrupt);
  const staged = await photos.first().getAttribute('data-id');
  assert(staged);
  const pending = base + '/api/studio-image?gallery=' + staged;
  assert.equal((await fetch(pending)).status, 404);
  assert.equal((await fetch(pending + '&thumb=1')).status, 404);
  assert.equal(await form.locator('[name=title]').inputValue(), 'Studio check service');
  await publish();
  const publishedPhoto = await fetch(pending);
  assert.equal(publishedPhoto.status, 200);
  assert.equal(
    Buffer.from(await publishedPhoto.arrayBuffer())
      .subarray(8, 12)
      .toString(),
    'WEBP',
  );
  const galleryUrls = await photos
    .locator('img')
    .evaluateAll((imgs) => imgs.map((img) => img.src.replace('/admin/studio-photo', '/api/studio-image')));
  assert.equal(galleryUrls.length, 2);
  for (const url of galleryUrls) {
    const r = await fetch(url);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'image/webp');
  }
  const photo =
    base +
    (await form.locator('.image img').first().getAttribute('src')).replace('/admin/studio-photo', '/api/studio-image');
  assert(photo.includes('/api/studio-image?'));
  await form
    .locator('.image img')
    .first()
    .evaluate((img) => img.decode());
  await photos
    .first()
    .locator('img')
    .evaluate((img) => img.decode());
  assert.equal((await fetch(photo)).headers.get('content-type'), 'image/webp');
  const publicHtml = await (await fetch(base + service)).text();
  assert(publicHtml.includes('Example scope'));
  assert(publicHtml.includes('Review drawings'));
  assert(publicHtml.includes('Related projects'));
  assert(publicHtml.indexOf('Second design') < publicHtml.indexOf('First design'));
  assert(publicHtml.includes('Example%20service%20question'));
  assert(publicHtml.includes(encodeURIComponent('https://tiadecors.com' + service)));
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
  await photos.first().locator('[type=file]').setInputFiles(file);
  await photos.last().locator('[data-remove]').click();
  await form.locator('[name=restore-heroImage]').check();
  await publish();
  assert.equal((await fetch(photo)).status, 404);
  for (const url of galleryUrls) assert.equal((await fetch(url)).status, 404);
  assert.equal(await photos.count(), 1);
  assert.equal((await fetch(base + '/admin/media/')).status, 403);
  const servicePhoto = await photos.first().getAttribute('data-id');
  await page.setViewportSize({ width: 390, height: 844 });
  const project = '/portfolio/coastal-harmony-home-commercial-2/';
  for (const path of ['/portfolio-2/', '/portfolio-3/']) {
    await page.goto(base + path);
    const captions = await page.locator('#projects article small').allTextContents();
    assert(captions.length > 1 && new Set(captions).size === captions.length, path + ' needs distinct captions');
  }
  await open(project);
  await form.locator('[data-pick=heroImage]').click();
  await page.locator('#picker input').fill('second design');
  await page.locator('#picker [data-file]:visible').first().click();
  await form.locator('[name=title]').fill('Studio check project');
  await form.locator('[name=location]').fill('Example location');
  await form.locator('[name=brief]').fill('A private test brief');
  await form.locator('[name=featured]').check();
  await form.locator('[name=area]').fill('240 m²');
  await form.locator('[name=solution]').fill('A flexible layout');
  await form.locator('summary').filter({ hasText: 'Related services' }).click();
  await form.locator('[name=related]').first().check();
  const reject = async (gallery) =>
    form.evaluate(async (f, gallery) => {
      const body = new FormData(f);
      body.set('gallery', JSON.stringify(gallery));
      return (await fetch('/admin/studio-api', { method: 'POST', headers: { 'x-studio-admin': '1' }, body })).status;
    }, gallery);
  assert.equal(await reject([{ id: servicePhoto, role: '', alt: 'Example', caption: '' }]), 400);
  await form.locator('[name=client]').fill('New client');
  assert(await form.locator('[name=clientPermission]').isVisible());
  assert.equal(await reject([]), 400);
  await form.locator('[name=client]').fill('');
  assert(await form.locator('[name=clientPermission]').isHidden());
  await form
    .locator('#files')
    .setInputFiles(
      ['service-img-4', 'service-img-5', 'service-img-6'].map((f) => 'public/assets/img/service/' + f + '.webp'),
    );
  for (const [i, alt] of ['Original layout', 'Finished layout', 'Dining room'].entries())
    await photos.nth(i).locator('.alt').fill(alt);
  await photos.nth(0).locator('select').selectOption('Before');
  await form.locator('[type=submit]').click();
  assert.match(await form.locator('footer span').innerText(), /Before and one After/);
  await photos.nth(1).locator('select').selectOption('After');
  await noOverflow();
  await snapshot('mobile-gallery');
  await publish();
  for (const path of [project, '/portfolio-2/', '/search/'])
    assert((await (await fetch(base + path)).text()).includes('Studio check project'), path);
  await page.goto(base + '/admin/media/');
  const used = page.locator('article').filter({ hasText: project });
  assert.equal(await used.filter({ hasText: service }).count(), 1);
  const deletion = new FormData();
  deletion.set('action', 'removeUnused');
  deletion.set('id', servicePhoto);
  assert.equal(
    (await fetch(api, { method: 'POST', headers: { ...headers, origin: base, 'x-studio-admin': '1' }, body: deletion }))
      .status,
    409,
  );
  await page.goto(base + '/portfolio-2/');
  assert.equal(await page.locator('#projects article a').first().getAttribute('href'), project);
  assert.equal(await page.locator('#projects nav [aria-current=page]').innerText(), 'Commercial');
  await noOverflow();
  assert.ok(await page.locator('h1').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  await snapshot('commercial');
  await page.goto(base + project);
  await noOverflow();
  assert.doesNotMatch(await page.locator('.project-details-meta').innerText(), /Client/i);
  await page.locator('figure').first().scrollIntoViewIfNeeded();
  await page
    .locator('figure img')
    .first()
    .evaluate((img) => img.decode());
  await snapshot('case-study');
  await page.locator('figure .open-photo').first().click();
  await page.locator('#photo-zoom').click();
  assert.equal(await page.locator('#photo-zoom').getAttribute('aria-pressed'), 'true');
  await page.locator('#photo-zoom').click();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#design-viewer img').getAttribute('alt'), 'Finished layout');
  await page.keyboard.press('Escape');
  assert.match(await page.locator('.project-details-wrap').innerText(), /A flexible layout/);
  assert.equal(await page.locator('figure img').count(), 3);
  assert.match(await page.locator('figure').first().innerText(), /Before/);
  assert.match(await page.locator('.connections').innerText(), /Related services/);
  const cta = page.locator('.studio-enquiry a');
  assert.equal(new URL(await cta.first().getAttribute('href'), base).searchParams.get('topic'), 'Studio check project');
  assert(new URL(await cta.last().getAttribute('href')).searchParams.get('text').includes(project));
  const contact = new URL(await cta.first().getAttribute('href'), base);
  assert.equal(contact.searchParams.get('studio'), project);
  await page.goto(contact.href);
  await page.locator('#enquiry [data-brief] summary').click();
  await page.locator('#enquiry [name=project]').selectOption('Villa');
  await page.locator('#enquiry [name=area]').fill('Marina');
  await page.locator('#enquiry [name=fullname]').fill('Private visitor');
  await page.reload();
  assert.equal(await page.locator('#enquiry [name=area]').inputValue(), 'Marina');
  const draft = new URL(await page.locator('#enquiry .chat-fallback').getAttribute('href')).searchParams.get('text');
  assert(
    draft.includes(project) &&
      draft.includes('Villa') &&
      draft.includes('Marina') &&
      !draft.includes('Private visitor'),
  );
  assert.equal(new URL(await page.locator('#contact-chat').getAttribute('href')).searchParams.get('text'), draft);
  assert(await page.locator('#enquiry [data-clear]').isVisible());
  await page.locator('#enquiry [data-clear]').click();
  await noOverflow();
  assert.equal(await page.locator('#enquiry [name=area]').inputValue(), '');
  await open('/portfolio-2/');
  const oldIntro = await form.locator('[name=summary]').inputValue();
  await form.locator('[name=summary]').fill('Studio check introduction');
  await publish();
  assert((await (await fetch(base + '/portfolio-2/')).text()).includes('Studio check introduction'));
  page.once('dialog', (d) => d.accept());
  await form.locator('#recover').click();
  assert.equal(await form.locator('[name=summary]').inputValue(), oldIntro);
  await publish();
  for (const [section, hub] of [
    ['services', '/service/'],
    ['portfolio', '/portfolio-2/'],
  ]) {
    const path = '/' + section + '/release-sample/';
    await page.goto(base + '/admin/' + section + '/');
    await page.locator('.new-entry summary').click();
    const create = page.locator('#create');
    await create.locator('[name=title]').fill('Release sample');
    assert.equal(await create.locator('[name=slug]').inputValue(), 'release-sample');
    await create.locator('[name=hub]').selectOption(hub);
    if (section === 'services') await create.locator('[name=copy]').selectOption(service);
    await create.locator('button').click();
    await form.waitFor();
    assert.equal(await form.locator('[name=path]').inputValue(), path);
    assert.equal((await fetch(base + path)).status, 404);
    const saveEntry = async (state) => {
      await form.locator('[name=state]').selectOption(state);
      page.once('dialog', (d) => d.accept());
      const loaded = page.waitForEvent('load');
      await form.locator('[type=submit]').click();
      await loaded;
      assert.equal(await form.locator('[name=state]').inputValue(), state);
    };
    await form.locator('[name=summary]').fill('Example description');
    await form.locator('[name=heroAlt]').fill('Example photo');
    await form.locator('[name=heroImage]').setInputFiles(file);
    await saveEntry('draft');
    const src =
      base +
      (await form.locator('.image img').first().getAttribute('src')).replace(
        '/admin/studio-photo',
        '/api/studio-image',
      );
    assert.equal((await fetch(src)).status, 404);
    await form
      .locator('.image img')
      .first()
      .evaluate((img) => img.decode());
    await saveEntry('published');
    assert.equal((await fetch(src)).status, 200);
    assert.equal((await fetch(base + path)).status, 200);
    for (const url of [hub, '/search/', '/studio-sitemap.xml'])
      assert((await (await fetch(base + url)).text()).includes(path), url);
    await saveEntry('archived');
    assert.equal((await fetch(src)).status, 404);
    assert.equal((await fetch(base + path)).status, 404);
    for (const url of [hub, '/search/', '/studio-sitemap.xml'])
      assert(!(await (await fetch(base + url)).text()).includes(path), url);
  }
  console.log('Studio editing, media, access, sitemap, 34 public routes and search passed.');
}
