import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.argv[2];
assert(root, 'Supply a designs folder or --live for the production R2 route');
const manifest = readFileSync(new URL('designs.sha256', import.meta.url), 'utf8')
  .trim()
  .split(/\r?\n/);
const hashes = new Map(manifest.map((line) => line.split('  ').reverse()));
const designs = JSON.parse(readFileSync('src/data/designs.json', 'utf8')).flatMap((group) => group.designs);
assert.equal(hashes.size, 2 * designs.length);
assert.equal(new Set(designs.map((d) => d.hash)).size, designs.length);
async function verify(name) {
  const expected = hashes.get(name);
  assert(expected, name);
  let bytes;
  if (root === '--live') {
    const res = await fetch('https://tiadecors.com/designs/' + name, {
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    });
    assert.equal(res.status, 200, name);
    assert.equal(res.headers.get('x-shop-storage'), 'r2', name);
    assert.equal(res.headers.get('content-type'), 'image/webp');
    bytes = Buffer.from(await res.arrayBuffer());
  } else bytes = readFileSync(join(root, name));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name);
  const image = sharp(bytes);
  const metadata = await image.metadata();
  assert.equal(metadata.format, 'webp');
  await image.resize(8).raw().toBuffer();
  return metadata;
}
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (designs.length) {
      const { hash, width, height } = designs.pop();
      const full = await verify(hash + '.webp');
      const small = await verify(hash + '-sm.webp');
      assert.equal(full.width, width);
      assert.equal(full.height, height);
      assert(small.width <= Math.min(width, 360));
    }
  }),
);
console.log('Verified SHA-256, decoding and dimensions for', hashes.size, 'images.');
