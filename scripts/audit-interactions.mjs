import { checkSectorMotion } from './sector-motion.mjs';
import { checkProjects } from './project-check.mjs';
import { checkSectors } from './sector-check.mjs';
import assert from 'node:assert/strict';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';
import { checkHomeKeyboard } from './home-keyboard.mjs';
const root = resolve('dist/client');
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  let file = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root + sep) && file !== root) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const status = existsSync(file) ? 200 : 404;
  if (status === 404) file = join(root, '404.html');
  res.writeHead(status, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
mkdirSync('.astro/site-verification', { recursive: true });
const browser = await chromium.launch();

// Blog thumbnails can use a different crop of the same source. Keep every
// preload and hero candidate in the check, excluding only distinct card images.
async function heroRequests(page, artwork) {
  return page.evaluate((name) => {
    const covers = new Set(
      [...document.querySelectorAll('.blog-section .post-thumb img')].map((img) => img.currentSrc),
    );
    const candidates = new Set();
    for (const el of document.querySelectorAll('img, picture source')) {
      if (el.closest('.blog-section')) continue;
      if (el.src) candidates.add(el.src);
      for (const item of el.srcset.split(',')) {
        if (item.trim()) candidates.add(new URL(item.trim().split(/\s+/)[0], document.baseURI).href);
      }
    }
    return performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.includes('/' + name + '.'))
      .filter((entry) => entry.initiatorType !== 'img' || candidates.has(entry.name) || !covers.has(entry.name))
      .map((entry) => [entry.name, entry.initiatorType]);
  }, artwork);
}

async function checkHeroDelivery(page, format) {
  const image = await page
    .locator('.antra-slider .hero-background img')
    .first()
    .evaluate((img) => img.currentSrc);
  const requests = await heroRequests(page, 'slider-img-1');
  assert(image.endsWith(format), image);
  assert.deepEqual(requests, [[image, 'link']], 'Preload only the displayed first slide');
  assert.equal(await page.locator('link[rel="preload"][as="font"]').count(), 0, 'Reserve early loading for the hero');
  return image;
}

async function checkHeroFontSwap(context, width) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 823 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { promise: fontsReady, resolve: release } = Promise.withResolvers();
  await page.route(base + '/assets/fonts/brand/*.woff2', async (route) => {
    await fontsReady;
    await route.continue();
  });
  try {
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() =>
      ['Cal Sans', 'Golos Text'].every((name) =>
        [...document.fonts].some((face) => face.family.includes(name) && face.status === 'loading'),
      ),
    );
    const hero = page.locator('.slider-content').first();
    const measure = () =>
      hero.evaluate((el) =>
        [...el.querySelectorAll('h1, .antra-desc p, .tl-primary-btn')].map((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          // Text nodes separated by a hidden mobile <br> can share a line.
          const tops = [...range.getClientRects()].filter((rect) => rect.width).map((rect) => rect.top);
          return [...new Set(tops)];
        }),
      );
    const before = await measure();
    release();
    await page.evaluate(() =>
      Promise.all([document.fonts.load('50px "Cal Sans"'), document.fonts.load('16px "Golos Text"')]),
    );
    const after = await measure();
    for (const [index, lines] of before.entries()) {
      assert.equal(after[index].length, lines.length, 'Hero line wrapping changed at ' + width + 'px');
      assert(
        lines.every((top, i) => Math.abs(after[index][i] - top) <= 2),
        'Hero text shifted at ' + width + 'px',
      );
    }
  } finally {
    release();
    await page.close();
  }
}

let errors = [];
try {
  const context = await browser.newContext();
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === base ? route.continue() : route.abort(),
  );
  for (const width of [412, 430]) await checkHeroFontSwap(context, width);
  const page = await context.newPage();
  await page.addInitScript(() => {
    const callbacks = new Map();
    window.conversions = [];
    window.addEventListener('tia:conversion', (event) => window.conversions.push(event.detail));
    let nextWidget = 0;
    window.turnstile = {
      render(container, options) {
        const id = `browser-test-widget-${++nextWidget}`;
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'cf-turnstile-response';
        container.dataset.browserTestWidget = id;
        container.appendChild(input);
        callbacks.set(id, options.callback);
        options.callback('browser-test-token');
        return id;
      },
      reset(id) {
        const container = document.querySelector(`[data-browser-test-widget="${id}"]`);
        const input = container?.querySelector('input[name="cf-turnstile-response"]');
        if (input) input.value = '';
        callbacks.get(id)?.('browser-test-token');
      },
    };
  });
  page.setDefaultTimeout(10000);
  await checkHomeKeyboard(browser, base);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (/Swiper Loop Warning/i.test(message.text())) errors.push(message.text());
  });
  for (const width of [1440, 390]) {
    console.log(`Checking controls at ${width}px`);
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + '/contact', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Open search dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Search the website' });
    await dialog.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    assert.equal(
      await page.getByRole('button', { name: 'Open search dialog' }).evaluate((el) => el === document.activeElement),
      true,
    );
    if (width === 390) {
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      const nav = page.getByRole('dialog', { name: 'Navigation', exact: true });
      await nav.waitFor({ state: 'visible' });
      assert.equal(await nav.locator('.mobile-quote').getAttribute('href'), '/contact/#enquiry');
      assert.equal(await nav.locator('.side-menu-head img').getAttribute('src'), '/assets/img/logo/tia-dark.svg');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await nav.evaluate((el) => el.contains(document.activeElement)), true);
      await page.keyboard.press('Escape');
      assert.equal(
        await page.getByRole('button', { name: 'Open navigation menu' }).getAttribute('aria-expanded'),
        'false',
      );
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      await nav.locator('.mobile-quote').click();
      await page.waitForURL('**/contact/#enquiry');
      await page.waitForSelector('#mobile-navigation[aria-hidden="true"]', { state: 'attached' });
      assert.equal(await page.locator('#mobile-navigation').getAttribute('aria-hidden'), 'true');
    }
    const listingLabels = new Map();
    for (const path of ['/portfolio/', '/portfolio-2/', '/portfolio-3/']) {
      await page.goto(base + path);
      for (const [href, label] of await page
        .locator('#projects article a')
        .evaluateAll((links) => links.map((a) => [a.pathname, a.querySelector('.position').textContent.trim()])))
        listingLabels.set(href, label);
    }
    await page.goto(base + '/search/?q=Coastal+Harmony+Home');
    const query = page.locator('#site-query');
    const matches = page.locator('[data-search-item]:visible h2 a');
    await page.waitForFunction(() => document.querySelector('#site-query').value === 'Coastal Harmony Home');
    assert.equal(await matches.count(), 10);
    const names = await matches.allTextContents();
    assert.equal(new Set(names).size, 10);
    for (const name of names) assert.equal(await page.getByRole('link', { name, exact: true }).count(), 1);
    await query.fill('');
    const destinations = await matches.evaluateAll((links) => links.map((a) => [a.pathname, a.textContent]));
    const index = new Map(destinations);
    assert.equal(index.size, destinations.length);
    assert(listingLabels.size >= 10);
    for (const [href, label] of listingLabels) assert(index.get(href)?.endsWith(label), href);
    assert(index.get('/portfolio-details/').includes('2025'));
    for (const term of ['pricing', 'price', 'privacy']) {
      await query.fill(term);
      const href = term === 'privacy' ? '/privacy/' : '/pricing/';
      assert(await page.locator('[data-search-item] h2 a[href="' + href + '"]').isVisible());
    }
    await query.fill('Residential 01');
    const first = matches.filter({ hasText: 'Residential · 01' });
    const destination = await first.getAttribute('href');
    await first.press('Enter');
    await page.waitForURL(base + destination);
    await page.goto(base + '/search?q=lighting', { waitUntil: 'networkidle' });
    const results = page.locator('[data-search-item]:visible');
    assert((await results.count()) > 0);
    for (const text of await results.allTextContents()) assert(text.toLowerCase().includes('lighting'));
    await page.locator('#site-query').fill('zzzz-no-matching-title');
    assert(await page.locator('[data-search-empty]').isVisible());
    await page.route('**/api/shop/catalogue?designs=example', (route) =>
      route.fulfill({ json: { products: [{ id: 'example', name: 'Example', price: null }] } }),
    );
    await page.goto(base + '/contact/?ref=TIA-example&quantity=4', { waitUntil: 'networkidle' });
    const draft = new URL(await page.locator('#enquiry .chat-fallback').getAttribute('href'));
    assert(await page.locator('#enquiry-name').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight));
    assert.equal(await page.locator('#contact-chat').getAttribute('href'), draft.href);
    await page.locator('.contact-options a[href="#enquiry-name"]').click();
    assert(await page.locator('#enquiry-name').evaluate((el) => el === document.activeElement));
    assert.match(draft.searchParams.get('text'), /TIA-example × 4/);
    await page.route('**/api/mail', (route) =>
      route.fulfill({ status: 400, body: 'Please complete the security check.' }),
    );
    await page.getByLabel('Full Name').fill('Test Visitor');
    await page.getByLabel('Phone *', { exact: true }).fill('+971500000000');
    await page.getByLabel('Email *', { exact: true }).fill('visitor@example.test');
    await page.getByLabel('Notes (optional)', { exact: true }).fill('A local browser test.');
    await page.getByRole('button', { name: 'Send Message' }).click();
    await page
      .getByRole('status')
      .filter({ hasText: 'Please complete the security check.' })
      .waitFor()
      .catch(async (error) => {
        console.log({
          errors,
          feedback: await page.locator('.form-feedback').allTextContents(),
          invalid: await page.locator(':invalid').evaluateAll((nodes) => nodes.map((n) => n.outerHTML)),
        });
        throw error;
      });
    assert.equal(await page.getByLabel('Full Name').inputValue(), 'Test Visitor');
    await page.unroute('**/api/mail');
    const references = [];
    await page.route('**/api/mail', (route) => {
      references.push(new URLSearchParams(route.request().postData()).get('reference'));
      return references.length === 1
        ? route.abort()
        : route.fulfill({ status: 409, body: 'We already accepted this enquiry.' });
    });
    const submitContact = page.getByRole('button', { name: 'Send Message' });
    await submitContact.click();
    await page.getByRole('status').filter({ hasText: "couldn't confirm delivery" }).waitFor();
    assert(references[0] && (await page.getByRole('status').filter({ hasText: references[0] }).count()) === 1);
    await submitContact.click();
    await page.getByRole('status').filter({ hasText: 'already accepted' }).waitFor();
    assert.equal(references[1], references[0]);
    assert.equal(await page.getByLabel('Full Name').inputValue(), 'Test Visitor');
    await page.unroute('**/api/mail');
    await page.getByLabel('Full Name').fill('Updated Visitor');
    await page.route('**/api/mail', async (route) => {
      assert.notEqual(new URLSearchParams(route.request().postData()).get('reference'), references[0]);
      await page.getByLabel('Full Name').fill('Edited during submission');
      await route.fulfill({ status: 200, body: 'Sent' });
    });
    await submitContact.click();
    await page.getByRole('status').filter({ hasText: 'latest edits' }).waitFor();
    assert.equal(await page.getByLabel('Full Name').inputValue(), 'Edited during submission');
    await page.unroute('**/api/mail');
    await page.route('**/api/mail', (route) =>
      route.fulfill({ status: 200, body: 'Thank you! Your message has been sent.' }),
    );
    await page.getByRole('button', { name: 'Send Message' }).click();
    await page.getByRole('status').filter({ hasText: 'Your message has been sent.' }).waitFor();
    assert.equal(await page.getByLabel('Full Name').inputValue(), '');
    assert.deepEqual(await page.evaluate(() => window.conversions), ['enquiry_start', 'enquiry', 'enquiry']);
    await page.unroute('**/api/mail');
    await page.screenshot({ path: `.astro/site-verification/contact-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(base, { waitUntil: 'networkidle' });
  const enquiry = page.locator('form#enquiry[action="/api/mail"]');
  await enquiry.scrollIntoViewIfNeeded();
  await page.route('**/api/mail', async (route) => {
    const body = new URLSearchParams(route.request().postData());
    assert.equal(body.get('cf-turnstile-response'), 'browser-test-token');
    assert.equal(body.get('message'), 'A local project enquiry.');
    assert(body.get('reference'));
    await route.fulfill({ status: 200, body: 'Thank you! Your message has been sent.' });
  });
  await enquiry.locator('[name=fullname]').fill('Test Visitor');
  await enquiry.locator('[name=phone]').fill('+971500000000');
  await enquiry.locator('[name=email]').fill('visitor@example.test');
  await enquiry.locator('[name=message]').fill('A local project enquiry.');
  assert.equal(await enquiry.locator('input[name="cf-turnstile-response"]').inputValue(), '');
  await enquiry.getByRole('button', { name: 'Send Message' }).click();
  await enquiry.getByRole('status').filter({ hasText: 'Your message has been sent' }).waitFor();
  assert.equal(await enquiry.locator('[name=email]').inputValue(), '');
  assert.deepEqual(await page.evaluate(() => window.conversions), ['enquiry_start', 'enquiry']);
  await page.unroute('**/api/mail');
  const routes = [
    '/',
    '/spaces/apartments',
    '/spaces/villas',
    '/spaces/retail-spaces',
    '/spaces/offices-workspaces',
    '/spaces/restaurants-cafes',
    '/spaces/hotels-resorts',
    '/spaces/renovation-makeovers',
    '/spaces/fit-out-custom-joinery',
    '/blog-grid',
    '/blog-list/2',
    '/blog-standard/2',
  ];
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of routes) {
    await page.goto(base + route, { waitUntil: 'networkidle' });
    if (route === '/') {
      await checkHeroDelivery(page, '.webp');
      const { gsap } = JSON.parse(readFileSync('package.json', 'utf8')).devDependencies;
      assert.deepEqual(
        await page.evaluate(() => [
          window.gsap?.version,
          window.ScrollTrigger?.version,
          window.mainSlider?.initialized,
        ]),
        [gsap, gsap, true],
      );
      const column = page.locator('main .row > [class*="col-"]').first();
      assert.equal(await column.evaluate((el) => getComputedStyle(el).paddingLeft), '12px');
      const heading = page.locator('main .section-heading.mb-0').first();
      assert.equal(await heading.evaluate((el) => getComputedStyle(el).marginBottom), '0px');
      const desktopScripts = await page.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .map((entry) => new URL(entry.name).pathname)
          .filter((path) => path.startsWith('/assets/js/')),
      );
      assert(!desktopScripts.includes('/assets/js/home-mobile.js'));
      assert(desktopScripts.length <= 15);
      assert(desktopScripts.reduce((total, path) => total + statSync(join(root, path)).size, 0) < 550000);
    }
    if (route === '/spaces/villas') {
      const blog = page.locator('.blog-carousel-2');
      const visible = await blog.evaluate((el) => {
        const bounds = el.getBoundingClientRect();
        return el.swiper.slides.filter((slide) => {
          const card = slide.getBoundingClientRect();
          return card.width > 0 && card.left >= bounds.left - 1 && card.right <= bounds.right + 1;
        }).length;
      });
      assert.equal(visible, 3, 'All three Villas blog cards should fit on desktop');
    }
    assert.equal(await page.locator('h1').count(), 1, `${route}: one primary heading`);
    assert(
      await page.locator('h1').evaluate((heading) => {
        for (let node = heading; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (Number(style.opacity) < 0.99 || style.visibility === 'hidden') return false;
        }
        return true;
      }),
      `${route}: primary heading must be visible immediately`,
    );
    assert.equal(await page.locator('img:not([width]),img:not([height])').count(), 0, `${route}: image dimensions`);
    assert((await page.locator('img[srcset]').count()) > 0, `${route}: responsive images`);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2),
      false,
      `${route}: horizontal overflow`,
    );
    await page.screenshot({
      path: `.astro/site-verification/${route === '/' ? 'home' : route.replaceAll('/', '_')}.png`,
      fullPage: false,
    });
  }
  await page.goto(base + '/blog-list/2');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://tiadecors.com/blog-grid/2/');
  assert.equal(await page.locator('script[src^="/assets/js/"]').count(), 0);
  const post = 'four-ways-for-creating-extra-space-in-small-homes';
  await page.goto(base + '/blog/' + post);
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  assert(
    schemas
      .flatMap((s) => JSON.parse(s))
      .some((s) => s['@type'] === 'BlogPosting' && s.datePublished && s.dateModified),
  );
  assert.match(await page.locator('h1').textContent(), /Four Ways/);
  assert((await page.locator('.tag-list a').count()) > 0);
  await page.locator('.tag-list a').first().click();
  assert.match(page.url(), /\/blog\/tag\//);
  assert((await page.locator('.post-card').count()) > 0);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(base, { waitUntil: 'networkidle' });
  const phoneHero = await checkHeroDelivery(page, '.avif');
  assert(statSync(join(root, new URL(phoneHero).pathname)).size < 20000, 'Keep the first phone slide below 20 KB');
  const mobileScripts = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => new URL(entry.name).pathname)
      .filter((path) => path.startsWith('/assets/js/')),
  );
  assert(mobileScripts.includes('/assets/js/home-mobile.js'));
  assert(!mobileScripts.includes('/assets/js/vendor/venobox.min.js'), 'Load the lightbox near its first use');
  assert(
    !mobileScripts.some((path) => /jquery|gsap|split-type|scroll-trigger|waypoints|odometer|main\.min/.test(path)),
  );
  const mobileBytes = mobileScripts.reduce((total, path) => total + statSync(join(root, path)).size, 0);
  assert(mobileBytes < 180000, 'Mobile home scripts exceed 180 KB');
  await page.waitForSelector('.antra-slider.swiper-initialized');
  assert.equal(await page.locator('.swiper-initialized:not(.antra-slider,.project-carousel)').count(), 0);
  assert.equal(await page.locator('.hero-actions a[href="/shop/"]').count(), 1);
  assert.equal(await page.locator('.hero-actions a[href="/contact/#enquiry"]').count(), 1);
  const featured = page.locator('.project-carousel .project-img img').first();
  await featured.evaluate((img) => img.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await featured.evaluate((img) => img.decode());
  assert.equal(
    new Set(
      await page
        .locator('.service-section a[href^="/services/"]')
        .evaluateAll((links) => links.map((link) => link.pathname)),
    ).size,
    9,
  );
  const serviceArt = page.locator('.service-section .bg-shape img');
  await serviceArt.evaluate((img) => img.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await serviceArt.evaluate((img) => img.decode());
  assert(await serviceArt.evaluate((img) => img.currentSrc.endsWith('/service-bg-shape-1-mobile.webp')));
  for (const region of await page.locator('[aria-roledescription="carousel"]').all()) {
    await region.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForFunction((el) => el.swiper?.initialized, await region.elementHandle());
  }

    assert.equal(await page.locator('.swiper-initialized').count(), 4);
    assert.equal(await page.locator('.home-testimonials blockquote').count(), 1);
    assert.equal(await page.locator('.home-testimonials .home-testimonials__author').count(), 1);
  assert.equal(await page.locator('.odometer-digit').count(), 11);
  const carouselState = await page.locator('[aria-roledescription="carousel"]').evaluateAll((carousels) =>
    carousels.map((carousel) => {
      const slides = [...carousel.querySelectorAll(':scope > .swiper-wrapper > .swiper-slide')];
      const hidden = slides.filter((slide) => slide.getAttribute('aria-hidden') === 'true');
      return {
        label: carousel.getAttribute('aria-label'),
        exposed: slides.length - hidden.length,
        hiddenInert: hidden.every((slide) => slide.inert),
      };
    }),
  );
  assert.deepEqual(
    carouselState,
    [
      { label: 'Featured projects', exposed: 1, hiddenInert: true },
      { label: 'Client logos', exposed: 2, hiddenInert: true },
      { label: 'Design articles', exposed: 1, hiddenInert: true },
    ],
    'Mobile homepage carousels expose only visible slides',
  );
  assert.equal(
    await page.locator('[data-text-animation] .line').count(),
    0,
    'Mobile home must not split text into animation wrappers',
  );
  assert.equal(
    await page.locator('.reveal, .img-reveal, [data-text-animation], .fade-top, .slide-anim').evaluateAll(
      (elements) =>
        elements.filter((element) => {
          const style = getComputedStyle(element);
          return style.visibility === 'hidden' || Number(style.opacity) < 0.99;
        }).length,
    ),
    0,
    'Mobile home motion targets must render without hidden scroll states',
  );
  assert(
    await page
      .locator('[data-background-mobile]')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundImage.includes(el.dataset.backgroundMobile)),
  );
  const specialty = page.locator('.specialties a').first();
  await specialty.focus();
  await page.waitForSelector('.primary-header.fixed');
  assert.equal(await specialty.getAttribute('href'), '/services/residential-interior-design/');
  assert(await specialty.evaluate((el) => el === document.activeElement));
  const gallery = page.locator('.gallary-scroll-item a').first();
  await gallery.scrollIntoViewIfNeeded();
  await page.waitForSelector('.gallery-scroll-wrap [aria-hidden="true"]');
  await gallery.click();
  await page.locator('.vbox-container').waitFor();
  assert.equal(
    await page.evaluate(
      () => performance.getEntriesByType('resource').filter((r) => r.name.endsWith('/venobox.min.js')).length,
    ),
    1,
    'Video and gallery share a single lightbox download',
  );
  await page.keyboard.press('Escape');
  await page.locator('.vbox-container').waitFor({ state: 'hidden' });
  await checkSectors(browser, base);
  await checkSectorMotion(browser, base);
  await checkProjects(browser, base);
  const reduced = await browser.newContext({ reducedMotion: 'reduce' });
  await reduced.route('**/*', (route) =>
    new URL(route.request().url()).origin === base ? route.continue() : route.abort(),
  );
  const reducedPage = await reduced.newPage();
  await reducedPage.setViewportSize({ width: 390, height: 844 });
  for (const [route, artwork] of [
    ['/spaces/restaurants-cafes/', 'hero-bg-1'],
    ['/spaces/villas/', 'slider-img-3'],
    ['/spaces/renovation-makeovers/', 'hero-img-3'],
    ['/about/', 'page-header-bg'],
    ['/blog/tag/design/', 'page-header-bg'],
  ]) {
    await reducedPage.goto(base + route);
    const images = await heroRequests(reducedPage, artwork);
    assert.equal(images.length, 1, route + ': only download the selected hero');
    assert(images[0][0].endsWith(artwork === 'page-header-bg' ? '.webp' : '.avif'), route);
    if (artwork !== 'hero-img-3') assert.equal(images[0][1], 'link', route + ': use matching preload');
  }
  const leadImage = reducedPage.locator('.post-card .post-thumb img').first();
  await leadImage.evaluate((img) => img.decode());
  assert(await leadImage.evaluate((img) => img.currentSrc.endsWith('.avif')));
  assert.deepEqual(
    await leadImage.evaluate((img) =>
      performance.getEntriesByName(img.currentSrc, 'resource').map((r) => r.initiatorType),
    ),
    ['link'],
    'The first archive card reuses one responsive preload',
  );
  assert.equal(await reducedPage.locator('.post-card img[loading="eager"]').count(), 1);
  for (const name of ['Open navigation menu', 'Open search dialog']) {
    const trigger = reducedPage.getByRole('button', { name });
    await trigger.click();
    const panel = reducedPage.getByRole('dialog');
    await panel.waitFor({ state: 'visible' });
    assert(await panel.evaluate((el) => el.contains(document.activeElement)), name + ': focus enters panel');
    await reducedPage.keyboard.press('Escape');
    assert(await trigger.evaluate((el) => el === document.activeElement), name + ': restore focus on Escape');
  }
  await reducedPage.setViewportSize({ width: 1280, height: 720 });
  await reducedPage.waitForFunction(() =>
    document.querySelector('.post-card .post-thumb img').currentSrc.endsWith('.webp'),
  );
  await leadImage.evaluate((img) => img.decode());
  await reducedPage.goto(base, { waitUntil: 'networkidle' });
  assert.equal(await reducedPage.evaluate(() => Boolean(window.ScrollSmoother?.get?.())), false);
  assert.equal(await reducedPage.evaluate(() => Boolean(window.mainSlider?.autoplay?.running)), false);
  // Check each boundary with a fresh document so earlier resizes cannot mask duplicate downloads.
  for (const width of [480, 481, 767, 768]) {
    await reducedPage.setViewportSize({ width, height: 844 });
    await reducedPage.goto(base + '/blog/tag/design/');
    const header = await reducedPage.locator('.page-header .bg-img').evaluate((el) => {
      const name = innerWidth <= 480 ? '--bg-phone' : innerWidth <= 767 ? '--bg-mobile' : '--bg-desktop';
      const expected = el.style.getPropertyValue(name).match(/url\(["']?([^"')]+)/)[1];
      const requests = performance.getEntriesByType('resource').filter((r) => r.name.includes('/page-header-bg.'));
      return {
        matched: getComputedStyle(el).backgroundImage.includes(expected),
        requests: requests.map((r) => [new URL(r.name).pathname === expected, r.initiatorType]),
      };
    });
    assert.deepEqual(header, { matched: true, requests: [[true, 'link']] }, 'Archive header at ' + width);
  }
  for (const width of [767, 768, 1440]) {
    await reducedPage.setViewportSize({ width, height: 900 });
    await reducedPage.goto(base + '/privacy/');
    const image = await reducedPage.locator('.page-header .bg-img').evaluate(async (el) => {
      const expected = innerWidth <= 767 ? el.dataset.backgroundMobile : el.dataset.background;
      const img = new Image();
      img.src = expected;
      await img.decode();
      return getComputedStyle(el).backgroundImage.includes(expected) && img.naturalWidth;
    });
    assert.equal(image, width <= 767 ? 960 : 1920);
  }
  const breadcrumb = reducedPage.getByRole('navigation', { name: 'Breadcrumb' });
  assert.equal(await breadcrumb.getByRole('link', { name: 'Home' }).getAttribute('href'), '/');
  assert.equal(
    await breadcrumb
      .locator('[aria-current="page"]')
      .innerText()
      .then((text) => text.toLowerCase()),
    'privacy',
  );
  assert.deepEqual(await reducedPage.locator('.page-header :is(h1,h2,h3,h4,h5,h6)').allTextContents(), ['Privacy']);
  await reducedPage.goto(base + '/faq/');
  const question = reducedPage.locator('.accordion-button').nth(1);
  await question.click();
  assert.equal(await question.getAttribute('aria-expanded'), 'true');
  assert.equal(await reducedPage.locator('.accordion-collapse.show').count(), 1);
  await reducedPage.goto(base + '/shop/1/');
  const tabs = reducedPage.locator('[role="tab"]');
  await tabs.first().press('ArrowRight');
  assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true');
  assert.equal(await reducedPage.locator('[role="tabpanel"]:visible').count(), 1);
  await reducedPage.goto(base + '/spaces/villas/');
  const villaGallery = reducedPage.locator('.gallary-carousel');
  assert(await villaGallery.evaluate((el) => !el.swiper));
  const galleryHeight = await villaGallery.evaluate((el) => el.clientHeight);
  await villaGallery.scrollIntoViewIfNeeded();
  await reducedPage.waitForFunction(() => document.querySelector('.gallary-carousel').swiper?.initialized);
  assert.equal(await villaGallery.evaluate((el) => el.clientHeight), galleryHeight);
  await reducedPage.locator('.gallary-carousel-wrap .swiper-prev').click();
  await reducedPage.waitForFunction(() => {
    const gallery = document.querySelector('.gallary-carousel').swiper;
    return gallery.realIndex === 1 && !gallery.animating;
  });
  assert((await villaGallery.locator('.swiper-slide[inert]').count()) > 0);
  const villaAnswer = reducedPage.locator('.planning details p').nth(1);
  assert(await villaAnswer.isHidden());
  await reducedPage.locator('.planning summary').nth(1).press('Enter');
  assert(await villaAnswer.isVisible());
  await reducedPage.goto(base + '/spaces/restaurants-cafes/');
  const restaurantQuestion = reducedPage.locator('.accordion-button').nth(1);
  const panel = reducedPage.locator('.accordion-collapse').nth(1);
  assert(await panel.isHidden());
  await restaurantQuestion.press('Enter');
  assert(await panel.isVisible());
  assert(await reducedPage.locator('.accordion-collapse').first().isHidden());
  await reducedPage.goto(base + '/spaces/retail-spaces/');
  const comparison = reducedPage.getByRole('slider', { name: 'Compare before and after' });
  await comparison.press('ArrowRight');
  assert.equal(await comparison.inputValue(), '51');
  await reducedPage.setViewportSize({ width: 390, height: 844 });
  for (const [index, plan] of ['Basic', 'Premium'].entries()) {
    await reducedPage.goto(base + '/spaces/retail-spaces/');
    const link = reducedPage.locator('.pricing-btn a').nth(index);
    if (index === 0) {
      await link.focus();
      await link.press('Enter');
    } else await link.click();
    await reducedPage.waitForURL('**/contact/?topic=*#enquiry');
    assert((await reducedPage.locator('#enquiry-message').inputValue()).includes('Retail ' + plan + ' Plan'));
  }
  await reducedPage.goto(base + '/shop/');
  const cards = reducedPage.locator('[data-category]:visible');
  assert.equal(await cards.count(), 9);
  const name = await cards.last().getAttribute('data-name');
  await reducedPage.getByRole('searchbox', { name: 'Search products' }).fill(name);
  assert.equal(await cards.count(), 1);
  await cards.first().locator('.title a').click();
  await reducedPage.getByLabel('Quantity').fill('3');
  await reducedPage.getByRole('button', { name: 'Enquire About This Item' }).click();
  await reducedPage.waitForURL('**/contact/?topic=*#enquiry');
  assert.equal(await reducedPage.locator('#enquiry-message').inputValue(), '');
  assert.equal(await reducedPage.locator('#enquiry [name=quantities]').inputValue(), '3');
  // Include noindex archive variants and utility pages, skipping redirect stubs.
  const scanRoutes = readdirSync(root, { recursive: true })
    .filter(
      (file) => file.endsWith('index.html') && !readFileSync(join(root, file), 'utf8').includes('http-equiv="refresh"'),
    )
    .map((file) => '/' + file.split(sep).join('/').slice(0, -10));
  const issues = [];
  async function scan() {
    const tab = await reduced.newPage();
    while (scanRoutes.length) {
      const path = scanRoutes.pop();
      await tab.setViewportSize({ width: 390, height: 844 });
      await tab.goto(base + path);
      await tab.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
      const failures = await tab.evaluate(async () => {
        await document.fonts.ready;
        const result = await window.axe.run({
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        });
        return result.violations.map((rule) => rule.id + ' ' + rule.nodes[0].target.join(' '));
      });
      if ((path.startsWith('/portfolio/') && path !== '/portfolio/') || path === '/portfolio-details/') {
        const cover = tab.locator('.cover img');
        await cover.evaluate((img) => img.decode());
        assert(await cover.evaluate((img) => img.getBoundingClientRect().top < innerHeight), path);
        assert.equal(await tab.locator('.project-details-meta dt').first().textContent(), 'Project type');
      }
      if (path.startsWith('/services/') || path === '/service-details/') {
        const action = tab.locator('.service-details-content > a').first();
        assert(
          await action.evaluate(
            (el) =>
              el.getBoundingClientRect().bottom <
              document.querySelector('.service-category-list').getBoundingClientRect().top,
          ),
          path,
        );
      }
      for (const issue of failures) issues.push(path + ' ' + issue);
      for (const width of [390, 1440]) {
        await tab.setViewportSize({ width, height: 900 });
        if (await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth))
          issues.push(path + ' overflow at ' + width);
        if (
          await tab.evaluate(() => {
            const title = document.querySelector('.page-header-content .title');
            if (!title) return false;
            const range = document.createRange();
            range.selectNodeContents(title);
            return [...range.getClientRects()].some((rect) => rect.left < -1 || rect.right > innerWidth + 1);
          })
        )
          issues.push(path + ' clipped heading at ' + width);
      }
    }
    await tab.close();
  }
  console.log('Scanning ' + scanRoutes.length + ' pages for accessibility and overflow');
  await Promise.all([scan(), scan(), scan()]);
  assert.deepEqual(issues, []);
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await noJs.route('**/*', (route) =>
    new URL(route.request().url()).origin === base ? route.continue() : route.abort(),
  );
  const plain = await noJs.newPage();
  await plain.goto(base, { waitUntil: 'networkidle' });
  assert(await plain.locator('h1').isVisible());
  for (const tab of [plain, reducedPage]) {
    if (tab !== plain) await tab.goto(base);
    const counter = tab.locator('.counter-item h3').first();
    assert.match(await counter.ariaSnapshot(), /22/);
    assert.equal(await counter.locator('.odometer').getAttribute('aria-hidden'), 'true');
    assert.equal(await tab.locator('.counter-text').first().getAttribute('aria-hidden'), 'true');
    assert(await counter.locator('.counter-readable').evaluate((el) => el.getBoundingClientRect().width <= 1));
  }
  const slides = plain.locator('.antra-slider .swiper-slide');
  assert.equal(Math.round((await slides.nth(0).boundingBox()).y), Math.round((await slides.nth(1).boundingBox()).y));
  assert.equal(await plain.locator('.preloader').count(), 0);
  const hero = plain.locator('.hero-background img').first();
  assert.equal(await hero.getAttribute('loading'), 'eager');
  assert.equal(await hero.getAttribute('fetchpriority'), 'high');
  assert(await hero.evaluate((img) => img.complete && img.naturalWidth > 0));
  const missing = await plain.goto(base + '/this-page-does-not-exist');
  assert.equal(missing.status(), 404);
  assert.match(await plain.locator('h1').textContent(), /Page Not Found/);
  // Transfer-size budgets catch accidental reintroduction of global plugins.
  const bootstrapPath = '/assets/css/bootstrap-home.min.css';
  assert(statSync(join(root, bootstrapPath)).size < 24000, 'Keep shared Bootstrap subset below 24 KB');
  const fullCss = readFileSync(join(root, 'assets/css/bootstrap.min.css'), 'utf8');
  const spacesPath = '/assets/css/bootstrap-spaces.min.css';
  const spacesCss = readFileSync(join(root, spacesPath), 'utf8');
  assert(Buffer.byteLength(spacesCss) < 32000, 'Keep the About and Spaces subset below 32 KB');
  const cssClasses = (css) => new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1]));
  const fullClasses = cssClasses(fullCss);
  const spaceClasses = cssClasses(spacesCss);
  for (const route of ['about', ...readdirSync(join(root, 'spaces')).map((slug) => 'spaces/' + slug)]) {
    const html = readFileSync(join(root, route, 'index.html'), 'utf8');
    assert(html.includes(spacesPath) && !html.includes('/assets/css/bootstrap.min.css'), route);
    for (const [, names] of html.matchAll(/\sclass="([^"]+)"/g)) {
      for (const token of names.split(/\s+/)) {
        // Active is a theme state, not a Bootstrap component on these pages.
        if (token !== 'active' && fullClasses.has(token)) {
          assert(spaceClasses.has(token), route + ': missing Bootstrap class ' + token);
        }
      }
    }
  }
  const homeCss = readFileSync(join(root, bootstrapPath), 'utf8');
  const archiveFiles = ['tag', 'category'].flatMap((kind) => {
    const dir = join('blog', kind);
    return readdirSync(join(root, dir), { recursive: true })
      .filter((path) => path.endsWith('index.html'))
      .map((file) => join(dir, file));
  });
  for (const file of ['index.html', 'privacy/index.html', ...archiveFiles]) {
    const html = readFileSync(join(root, file), 'utf8');
    assert.equal(html.match(/<style data-bootstrap>([\s\S]*?)<\/style>/)?.[1], homeCss, file);
    assert(!html.includes(bootstrapPath) && !html.includes('/assets/css/bootstrap.min.css'), file);
    const head = html.split('</head>')[0].replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
    const blocking = [...head.matchAll(/<link [^>]*rel="stylesheet"[^>]*>/g)].filter(
      ([link]) => !link.includes('media="print"'),
    );
    assert.equal(blocking.length, 0, file + ': unexpected render-blocking stylesheet');
    for (const cls of html.matchAll(/ class="([^"]+)"/g)) {
      for (const token of cls[1].split(/\s+/)) {
        if (!/^[a-z][a-z0-9-]+$/.test(token)) continue;
        const selector = new RegExp('\\.' + token + '(?![a-z0-9-])');
        if (selector.test(fullCss)) assert(selector.test(homeCss), file + ': missing Bootstrap class ' + token);
        if (/^[mp][trbl]-[1-9]\d*$/.test(token)) {
          assert(selector.test(head), file + ': missing spacing utility ' + token);
        }
      }
    }
  }
  assert.deepEqual(errors, [], 'Browser JavaScript errors');
  console.log(
    `Interaction audit passed: desktop/mobile search, menus, contact feedback, headings, responsive images, categories, canonical URLs, reduced motion and no-JS rendering. Mobile home scripts: ${mobileScripts.length} files / ${mobileBytes} bytes.`,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
