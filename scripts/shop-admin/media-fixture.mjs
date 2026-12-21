import { getPlatformProxy } from 'wrangler';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

export async function seedMedia(db) {
  const root = process.env.SHOP_DESIGN_DIR || (existsSync('public/designs') ? 'public/designs' : '');
  const manifest = readFileSync('scripts/shop-admin/designs.sha256', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split('  '));
  const keys = new Map(manifest.map(([hash, file]) => ['/designs/' + file, hash]));
  const proxy = await getPlatformProxy({ persist: { path: resolve(db, 'v3') }, remoteBindings: false });
  // A fresh checkout can run offline. Real image integrity is covered by verify-media.mjs.
  const sample = await sharp({ create: { width: 120, height: 160, channels: 3, background: '#e7dacb' } })
    .webp()
    .toBuffer();
  try {
    const upload = async () => {
      while (manifest.length) {
        const [hash, file] = manifest.pop();
        const bytes = root ? readFileSync(resolve(root, file)) : sample;
        if (root) assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
        await proxy.env.SHOP_MEDIA.put('designs/' + file, bytes);
      }
    };
    await Promise.all(Array.from({ length: 10 }, upload));
  } finally {
    await proxy.dispose();
  }
  console.log('Seeded local R2', keys.size, root ? 'verified WebPs' : 'offline test fixtures');
  return keys;
}
