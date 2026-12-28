import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

// Independent diagnostic rounds. A later success never replaces an earlier failure.
const [sha, target] = process.argv.slice(2);
assert.match(sha, /^[a-f0-9]{40}$/);
assert(['production', 'staging'].includes(target));
const base = target === 'production' ? 'https://tiadecors.com' : 'https://tia-staging.b2bijith.workers.dev';
const get = (path) => fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
async function verify() {
  const revision = await get('/revision.txt?sha=' + sha);
  assert.equal((await revision.text()).trim(), sha);
}
const id = 'design-pebble-bathroom-vanity-01001';
const routes = [
  '/shop/',
  '/shop/category/bathroom/',
  '/shop/category/bathroom/bathroom-vanity/',
  '/shop/category/bedroom/',
  '/shop/category/walls/',
  '/shop/p/' + id + '/',
  '/api/shop/catalogue?cards=1',
  '/api/shop/catalogue?item=' + id,
  '/shop/directory/',
  '/shop-sitemap.xml',
];
const counts = { ok: 0, serverErrors: 0, fallback: 0, invalid: 0 };
try {
  for (let round = 0; round < 6; round++) {
    await verify();
    for (const path of routes) {
      try {
        const response = await get(path);
        const body = await response.text();
        if (response.status >= 500) counts.serverErrors++;
        else if (response.status !== 200) counts.invalid++;
        else if (path === '/shop/' && !body.includes('data-server-rendered="1"')) counts.fallback++;
        else {
          if (path.includes('category/')) assert.equal(body.split('data-shop-id=').length - 1, 24);
          else if (path.includes('cards=')) assert(JSON.parse(body).products.length >= 1395);
          else if (path.includes('item=')) assert.equal(JSON.parse(body).products[0].id, id);
          else assert(body.includes(id) || path === '/shop/');
          counts.ok++;
        }
      } catch {
        counts.invalid++;
      }
      await delay(1400);
    }
    console.log(target, round + 1, counts);
  }
} finally {
  await verify();
}
assert.equal(counts.ok, 60);
