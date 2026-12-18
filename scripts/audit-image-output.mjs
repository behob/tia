import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const root = 'dist/client';
const logo = '/assets/img/logo/tia.svg';
for (const file of [logo, '/assets/img/logo/tia-dark.svg']) {
  const artwork = readFileSync(join(root, file), 'utf8');
  assert.match(artwork, /viewBox="0 0 124 29"/);
  assert.doesNotMatch(artwork, /<image\b/i, 'Keep the logo vector-based at high pixel densities');
}
const header = readFileSync(join(root, 'index.html'), 'utf8').match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0];
assert(header?.includes('src="' + logo + '"'), 'Homepage header must use the scalable logo');
const pageHeader = readFileSync(join(root, 'privacy/index.html'), 'utf8');
const desktopBg = '/assets/img/bg-img/page-header-bg.webp';
assert(pageHeader.includes('data-background="' + desktopBg + '"'));
assert(
  readFileSync(join(root, desktopBg)).equals(readFileSync('src/assets/images/bg-img/page-header-bg.webp')),
  'Keep desktop and mobile source images identical',
);
const mobileBg = pageHeader.match(/data-background-mobile="(\/_astro\/page-header-bg[^"]+)"/)?.[1];
assert(desktopBg && mobileBg && desktopBg !== mobileBg);
const phone = await sharp(join(root, mobileBg)).metadata();
assert.equal(phone.width, 960);
assert.equal(phone.height, 360);
assert(
  statSync(join(root, mobileBg)).size < statSync(join(root, desktopBg)).size,
  'Page header crop must reduce bytes',
);
const archive = readFileSync(join(root, 'blog/tag/design/index.html'), 'utf8');
const phoneBg = archive.match(/--bg-phone:url\((\/_astro\/page-header-bg[^)]+)\)/)?.[1];
assert(phoneBg, 'Missing phone archive header');
const crop = await sharp(join(root, phoneBg)).metadata();
assert.equal(crop.width, 544);
assert.equal(crop.height, phone.height, 'Preserve header scale and vertical framing');
assert(statSync(join(root, phoneBg)).size < statSync(join(root, mobileBg)).size, 'Phone crop must save bytes');

const variants = new Map();
for (const file of readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.html'))) {
  const html = readFileSync(join(root, file), 'utf8');
  assert(!/src="[^"]*\/logo-[12][.]/.test(html), 'Legacy logo on ' + file);
  for (const [, set] of html.matchAll(/srcset="([^"]+)"/g))
    for (const variant of set.split(',')) {
      const match = variant.trim().match(/^(\/_astro\/\S+) (\d+)w$/);
      if (match) variants.set(match[1], Number(match[2]));
    }
}
assert(variants.size > 100, 'Expected generated responsive image variants');
for (const [src, width] of variants) {
  const path = join(root, decodeURIComponent(src));
  assert(statSync(path).size > 0);
  const actual = await sharp(path).metadata();
  assert.equal(actual.width, width, `Responsive image is not resized: ${src}`);
}
console.log(`Image output audit passed for ${variants.size} actual resized variants.`);
