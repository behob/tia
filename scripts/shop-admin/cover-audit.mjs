import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

export async function coverAudit(browser, base, read, post, label) {
  assert.match(label, /^[a-z0-9-]+$/);
  const originals = JSON.parse(readFileSync('src/lib/blog/originals.json'));
  const variants = await (await fetch(base + '/teaser-covers.json')).json();
  const routes = [
    '/',
    ...readdirSync('src/content/sectors')
      .filter((f) => f.endsWith('.json'))
      .map((f) => '/spaces/' + f.slice(0, -5) + '/'),
  ];
  const rows = [];
  const measure = async (state) => {
    const posts = (await read())
      .filter((p) => p.data.status === 'published')
      .sort((a, b) => b.data.date.localeCompare(a.data.date));
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, javaScriptEnabled: false });
      await page.route('**/*', (r) => (new URL(r.request().url()).origin === base ? r.continue() : r.abort()));
      const start = rows.length;
      for (const route of routes) {
        await page.goto(base + route, { waitUntil: 'domcontentloaded' });
        const cards = page.locator('.blog-section .post-card');
        for (const [i, card] of (await cards.all()).entries()) {
          const img = card.locator('.post-thumb img');
          const info = await img.evaluate(async (el) => {
            el.loading = 'eager';
            await el.decode();
            const css = getComputedStyle(el);
            return {
              src: new URL(el.currentSrc).pathname,
              alt: el.alt,
              sizes: el.sizes,
              responsive: !!el.srcset,
              box: [el.clientWidth, el.clientHeight],
              fit: css.objectFit,
              position: css.objectPosition,
              crop: [Number(el.getAttribute('width')), Number(el.getAttribute('height'))],
            };
          });
          const href = await card.locator('.title a').getAttribute('href');
          const article = posts[i];
          assert.equal(href, '/blog/' + article.slug + '/');
          assert.equal(info.alt, route === '/' ? article.data.title : '');
          assert.equal(info.fit, 'cover');
          assert.equal(info.position, '50% 50%');
          const source = originals[article.data.image.split('/').at(-1)];
          if (source) {
            const variant = variants.find(
              (item) => item.image === source && item.width === info.crop[0] && item.height === info.crop[1],
            );
            assert(variant?.srcset.includes(info.src + ' '), route + ' ' + info.src);
            assert(info.responsive && info.sizes);
          } else {
            assert.equal(info.src, article.data.image);
            assert(!info.responsive);
          }
          const response = await fetch(base + info.src);
          assert(response.ok);
          const body = Buffer.from(await response.arrayBuffer());
          const meta = await sharp(body).metadata();
          rows.push({
            state,
            width,
            route,
            slot: i,
            href,
            ...info,
            bytes: body.length,
            decoded: [meta.width, meta.height],
          });
        }
      }
      await page.close();
      const sample = rows.slice(start);
      assert.equal(sample.length, 27);
      console.log(
        state,
        width,
        sample.filter((r) => r.responsive).length,
        'responsive,',
        sample.reduce((n, r) => n + r.bytes, 0),
        'bytes',
      );
      writeFileSync('.astro/covers-' + label + '.json', JSON.stringify(rows, null, 2));
    }
  };
  await measure('original');
  const second = (await read())[1];
  assert.equal((await post({ ...second, data: { ...second.data, date: '2026-04-10' } })).status, 200);
  await measure('reordered');
  const updated = (await read()).find((p) => p.slug === second.slug);
  assert.equal((await post({ ...updated, data: second.data })).status, 200);
  return async () => {
    await measure('uploaded');
    execFileSync(
      process.execPath,
      ['scripts/audit-performance.mjs', '--base-url=' + base, '--runs=3', '--output=.astro/mobile-' + label + '.json'],
      { stdio: 'inherit' },
    );
  };
}
