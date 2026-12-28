import { restoreDatabase } from './restore.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const verify = process.argv[2] === '--verify';
const name = verify ? process.argv[3] : new Date().toISOString().replaceAll(':', '-');
assert(name && /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]+$/.test(name), 'Provide a snapshot folder name');
const root = resolve('.wrangler/backups', name),
  file = join(root, 'shop.sql'),
  manifest = join(root, 'media.json');
const hash = (data, algo = 'sha256') => createHash(algo).update(data).digest('hex');
const cli = (...args) =>
  execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
const staging = process.argv[2] === '--staging';
assert(verify || staging || !process.argv[2], 'Use --staging or omit for production');
const fileName = staging ? 'wrangler.staging.json' : 'wrangler.json';
const config = JSON.parse(readFileSync(fileName));
const suffix = staging ? '-staging' : '';
assert.equal(config.name, 'tia' + suffix);
const bucket = 'tia-shop-media' + suffix;
assert.equal(config.r2_buckets[0].bucket_name, bucket);
assert.equal(config.d1_databases[0].database_name, 'tia-shop' + suffix);
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const originals = read('src/lib/blog/originals.json');
const designs = readFileSync('scripts/shop-admin/designs.sha256', 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((line) => line.split('  '));
if (!verify) {
  mkdirSync('.wrangler/backups', { recursive: true });
  mkdirSync(root, { mode: 0o700 });
  console.log('Creating', name);
  const { accounts } = JSON.parse(cli('whoami', '--json'));
  assert.equal(accounts.length, 1, 'Select one Wrangler account');
  const auth = JSON.parse(cli('auth', 'token', '--json')).token;
  const base = 'https://api.cloudflare.com/client/v4/accounts/' + accounts[0].id + '/r2/buckets/' + bucket + '/objects';
  async function get(suffix) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(base + suffix, {
        redirect: 'error',
        headers: { Authorization: 'Bearer ' + auth },
        signal: AbortSignal.timeout(30000),
      });
      if (res.ok) return res;
      if (res.status !== 429 && res.status < 500) throw Error('Storage read failed: ' + res.status);
      await sleep(15000 * (attempt + 1));
    }
    throw Error('Storage unavailable');
  }
  cli('d1', 'export', 'SHOP_DB', '-c', fileName, '--remote', '--output', file);
  const keys = {};
  let cursor = '';
  do {
    const page = await (await get('?limit=1000' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''))).json();
    for (const { key, etag } of page.result) {
      assert(/^(blog|uploads|designs)\/[a-zA-Z0-9_-]+\.webp$/.test(key), 'Unexpected object key');
      const local =
        key.startsWith('designs/') && process.env.SHOP_DESIGN_DIR
          ? join(process.env.SHOP_DESIGN_DIR, key.slice(8))
          : null;
      let data = local && existsSync(local) ? readFileSync(local) : null;
      if (!data || hash(data, 'md5') !== etag) {
        data = Buffer.from(await (await get('/' + key)).arrayBuffer());
        await sleep(275);
      }
      assert.equal(hash(data, 'md5'), etag, 'Object changed during backup');
      keys[key] = hash(data);
      mkdirSync(join(root, key.split('/')[0]), { recursive: true });
      writeFileSync(join(root, key), data, { flag: 'wx', mode: 0o600 });
    }
    cursor = page.result_info?.is_truncated ? page.result_info.cursor : '';
  } while (cursor);
  // Lazy original blog files can still live exclusively in static assets.
  for (const [id, path] of Object.entries(originals)) {
    const key = 'blog/' + id;
    if (keys[key]) continue;
    const data = readFileSync('public' + path);
    mkdirSync(join(root, 'blog'), { recursive: true });
    writeFileSync(join(root, key), data, { flag: 'wx', mode: 0o600 });
    keys[key] = hash(data);
  }
  writeFileSync(manifest, JSON.stringify({ keys, sql: hash(readFileSync(file)) }));
}
const { keys, sql } = read(manifest);
assert.equal(hash(readFileSync(file)), sql);
const db = restoreDatabase(readFileSync(file, 'utf8'));
for (const [digest, image] of designs) assert.equal(keys['designs/' + image], digest);
for (const row of db
  .prepare('SELECT object_key FROM blog_media UNION SELECT object_key FROM shop_media WHERE object_key IS NOT NULL')
  .all())
  assert(keys[row.object_key], 'Missing object ' + row.object_key);
for (const [key, digest] of Object.entries(keys)) {
  assert(/^(blog|uploads|designs)\/[a-zA-Z0-9_-]+\.webp$/.test(key));
  const data = readFileSync(join(root, key));
  assert.equal(hash(data), digest);
  await sharp(data).resize(8).raw().toBuffer();
}
console.log(
  'Restore verified',
  Object.keys(keys).length,
  'WebPs',
  db.prepare('SELECT count(*) AS products FROM shop_products').get().products,
  'products',
  db.prepare('SELECT count(*) AS posts FROM blog_posts').get().posts,
  'posts',
);
db.close();
