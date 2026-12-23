import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkStudioRelease } from './studio-release.mjs';
const [prod, stage] = ['wrangler.json', 'wrangler.staging.json'].map((file) => JSON.parse(readFileSync(file)));
assert.equal(stage.name, 'tia-staging');
assert.deepEqual(prod.send_email, [{ name: 'CONTACT_MAIL', destination_address: 'info@tiadecors.com' }]);
assert(!stage.send_email?.length, 'Staging must have no email sending bindings');
for (const item of stage.ai_search ?? []) {
  assert(
    !(prod.ai_search ?? []).some((p) => p.instance_name === item.instance_name),
    'Staging must not share a production AI Search instance',
  );
}
assert.equal(prod.workers_dev, false);
for (const [group, field] of [
  ['d1_databases', 'database_id'],
  ['r2_buckets', 'bucket_name'],
  ['kv_namespaces', 'id'],
]) {
  assert.deepEqual(
    stage[group].map((r) => r.binding),
    prod[group].map((r) => r.binding),
  );
  for (const item of stage[group])
    assert(item[field] && !prod[group].some((p) => p[field] === item[field]), group + ' must be isolated');
}
assert.deepEqual(stage.assets.run_worker_first, prod.assets.run_worker_first);
for (const config of [stage, prod]) assert(!JSON.stringify(config).includes('SHOP_TEST_PUBLIC_KEY'));
const target = process.argv[2];
const host = { production: 'https://tiadecors.com', staging: 'https://tia-staging.b2bijith.workers.dev' }[target];
if (target) {
  assert(typeof host === 'string');
  const request = (path, headers = {}) =>
    fetch(host + path, { headers, redirect: 'manual', signal: AbortSignal.timeout(30000) });
  async function get(path, status = 200, headers = {}) {
    const r = await request(path, headers);
    assert.equal(r.status, status, path);
    return r;
  }
  await checkStudioRelease(request, target);
  const cards = await get('/api/shop/catalogue?cards=1');
  const etag = cards.headers.get('etag');
  assert(etag);
  await get('/api/shop/catalogue?cards=1', 304, { 'If-None-Match': etag });
  const { products } = await cards.json();
  assert(products.length >= 12);
  const html = await (await get('/shop/')).text();
  assert.equal(html.split('data-shop-id=').length - 1, 12);
  const item = products.find((p) => p.id.startsWith('design-'));
  assert(item);
  await get('/shop/p/' + item.id + '/');
  for (const src of [item.images[0], item.images[0].replace('.webp', '-sm.webp')]) {
    assert.match(src, /^\/designs\/[0-9a-f]+(-sm)?\.webp$/);
    const image = await get(src);
    assert.equal(image.headers.get('x-shop-storage'), 'r2');
    assert.equal(image.headers.get('content-type'), 'image/webp');
  }
  for (const path of ['/shop-sitemap.xml', '/blog-sitemap.xml']) {
    const xml = await (await get(path)).text();
    assert(xml.includes('<loc>') && !xml.includes('/admin/'));
  }
  console.log(host, products.length, 'products, public rendering, revalidation, media and private routes passed');
}
console.log('Worker isolation checks passed');
