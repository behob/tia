import { localD1 } from './local-d1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleDesignSearch, hitsFromChunks, isNaturalLanguageQuery } from '../src/lib/shop/design-search.ts';

assert.equal(isNaturalLanguageQuery('walnut tv wall'), false);
assert.equal(isNaturalLanguageQuery('warm minimalist majlis with walnut panels'), true);
assert.deepEqual(
  hitsFromChunks([
    { score: 0.61234, item: { key: 'design-walnut-panel-38001.md' } },
    { score: 0.5, item: { key: 'design-walnut-panel-38001.md' } },
    { score: 0.4, item: { key: 'not-a-design.md' } },
  ]),
  [{ id: 'design-walnut-panel-38001', score: 0.612 }],
);

const request = (body, headers = {}) =>
  new Request('https://tiadecors.com/api/design-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://tiadecors.com', ...headers },
    body: JSON.stringify(body),
  });
const query = { q: 'warm minimalist majlis with walnut panels' };

test('search reserves a monthly allowance before dispatch', async (t) => {
  const db = await localD1(t);
  let searches = 0;
  const kv = new Map();
  const env = {
    SHOP_DB: db,
    DESIGN_SEARCH: {
      async search(input) {
        searches++;
        assert.equal(input.query, query.q);
        assert.equal(input.ai_search_options.retrieval.max_num_results, 24);
        return { chunks: [{ score: 0.6, item: { key: 'design-walnut-panel-38001.md' } }] };
      },
    },
    SESSION: {
      async get(key) {
        return kv.get(key) ?? null;
      },
      async put(key, value) {
        kv.set(key, value);
      },
    },
  };
  const noCache = { match: async () => undefined, put: async () => undefined };

  assert.equal(
    (await handleDesignSearch(request(query, { Origin: 'https://example.test' }), env, noCache)).status,
    403,
  );
  assert.equal((await handleDesignSearch(request({ q: 'walnut' }), env, noCache)).status, 400);
  assert.equal((await handleDesignSearch(request(query), {}, noCache)).status, 503);

  const ok = await handleDesignSearch(request({ ...query, category: 'Walls', max: 20000 }), env, noCache);
  assert.equal(ok.status, 200);
  assert.deepEqual((await ok.json()).hits, [{ id: 'design-walnut-panel-38001', score: 0.6 }]);
  assert.equal(searches, 1);
  assert.equal((await db.prepare('SELECT used FROM search_budget').first()).used, 1);

  // Cap reached: no further AI Search call, storefront falls back.
  const capped = await handleDesignSearch(request(query), { ...env, AI_SEARCH_MONTHLY_CAP: '1' }, noCache);
  assert.equal(capped.status, 429);
  assert.equal(searches, 1);

  // Cache hit: served without counting against the cap.
  const cache = {
    match: async () => Response.json({ hits: [{ id: 'design-cached-1', score: 0.9 }] }),
    put: async () => undefined,
  };
  const cached = await handleDesignSearch(request(query), { ...env, AI_SEARCH_MONTHLY_CAP: '1' }, cache);
  assert.equal(cached.status, 200);
  assert.equal(searches, 1);

  const call = (extra) => handleDesignSearch(request(query), { ...env, ...extra }, noCache);
  const responses = await Promise.all(Array.from({ length: 8 }, () => call({ AI_SEARCH_MONTHLY_CAP: '3' })));
  assert.equal(responses.filter((r) => r.status === 200).length, 2);
  assert.equal(searches, 3);
  assert.equal((await call({ AI_SEARCH_MONTHLY_CAP: '0' })).status, 429);
  assert.equal((await call({ SHOP_DB: undefined })).status, 503);
  await db.prepare('DELETE FROM search_budget').run();
  assert.equal((await call({ SESSION: { get: async () => '900' } })).status, 429);
  assert.equal(
    (
      await call({
        SESSION: {
          get: async () => {
            throw Error();
          },
        },
      })
    ).status,
    503,
  );
  assert.equal(searches, 3);
});
