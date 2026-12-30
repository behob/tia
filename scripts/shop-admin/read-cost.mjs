import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { localD1 } from '../local-d1.mjs';

// Match the extensionless TypeScript imports used by Astro.
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL?.endsWith('.ts') && name.startsWith('.') && !/\.\w+$/.test(name)) name += '.ts';
    const resolved = next(name, context);
    return name.endsWith('.json') ? { ...resolved, importAttributes: { type: 'json' } } : resolved;
  },
});
const shop = '../../src/lib/shop/';
const sql = await import(shop + 'public-rows.ts');
const { designs } = await import(shop + 'designs.ts');
const { initialize } = await import(shop + 'rows.ts');
const { relatedDesignsForPost } = await import(shop + 'related-designs.ts');
const { landings } = await import(shop + 'landings.ts');
let close;
try {
  const raw = await localD1({ after: (fn) => (close = fn) });
  await initialize(raw, {
    revision: 0,
    products: designs,
    categories: [...new Set(designs.map((p) => p.category))],
    media: [...new Set(designs.flatMap((p) => p.images))],
  });
  let metrics;
  const count = (result) => {
    metrics.rows += result.meta.rows_read;
    metrics.sqlMs += result.meta.timings.sql_duration_ms;
    metrics.statements++;
    return result;
  };
  const wrap = (stmt) => ({
    stmt,
    bind: (...args) => wrap(stmt.bind(...args)),
    all: async () => {
      metrics.requests++;
      return count(await stmt.all());
    },
    first: async () => {
      metrics.requests++;
      return count(await stmt.all()).results[0] ?? null;
    },
  });
  const db = {
    prepare: (text) => wrap(raw.prepare(text)),
    batch: async (queries) => {
      metrics.requests++;
      return (await raw.batch(queries.map((q) => q.stmt))).map(count);
    },
  };
  const report = {};
  async function measure(label, task, before) {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      await before?.();
      metrics = { rows: 0, sqlMs: 0, statements: 0, requests: 0 };
      const start = performance.now();
      const result = await task();
      const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
      const bytes = result == null ? 0 : Buffer.byteLength(JSON.stringify(result));
      runs.push({ ...metrics, elapsedMs, bytes });
    }
    report[label] = Object.fromEntries(
      Object.keys(runs[0]).map((key) => [key, runs.map((run) => run[key]).sort((a, b) => a - b)[1]]),
    );
  }
  const id = designs[0].id;
  for (const [label, task, revision] of [
    ['shop', () => sql.catalogueFirstPage(db, 12), () => sql.publishedShopRevision(db)],
    ['detail', () => sql.productSelection(db, id), () => sql.publicRevision(db, id)],
    ['directory', () => sql.directory(db)],
    ['sitemap', () => sql.shopSitemap(db)],
    ['cards', () => sql.publicCatalogue(db, null, true)],
  ]) {
    await measure(label, task);
    await measure(label + ' 304', async () => {
      assert.equal(await (revision ? revision() : sql.publicRevision(db)), 0);
    });
  }
  const category = async (cached = false) => {
    const taxonomy = await sql.shopTaxonomy(db);
    const saved = await landings(db);
    assert.equal(taxonomy.revision, 0);
    if (!cached) return { taxonomy, saved, page: await sql.categoryItems(db, 'Bathroom', null, 24, 24) };
  };
  const article = () => relatedDesignsForPost(db, { title: 'Bathroom', category: 'Design', tags: [], sections: [] });
  const invalidate = () => raw.prepare('UPDATE shop_state SET token=? WHERE id=1').bind(crypto.randomUUID()).run();
  await measure('category after change', () => category(), invalidate);
  await measure('category page 2', () => category());
  await measure('category 304', () => category(true));
  await measure('article after change', article, invalidate);
  await measure('article', article);
  await measure('matching article', () =>
    relatedDesignsForPost(db, { title: designs[0].group, category: 'Design', tags: [], sections: [] }),
  );
  assert(report['category 304'].rows < report['category after change'].rows);
  assert(report.article.rows < report['article after change'].rows);
  for (const n of [1, 12]) {
    const ids = designs
      .slice(0, n)
      .map((p) => p.id)
      .reverse();
    await measure('history ' + n, async () => {
      const result = await sql.historyCards(db, ids);
      assert.deepEqual(
        result.products.map((p) => p.id),
        ids,
      );
      return result;
    });
    assert(report['history ' + n].rows < report.cards.rows && report['history ' + n].bytes < report.cards.bytes);
  }
  for (const n of [1, 11]) {
    const recent = designs
      .slice(0, n)
      .map((p) => p.id)
      .reverse();
    await measure('recent ' + n, async () => {
      const result = await sql.recentCards(db, recent);
      assert.deepEqual(
        result.products.map((p) => p.id),
        recent,
      );
      return result;
    });
    assert(report['recent ' + n].rows < report.cards.rows && report['recent ' + n].bytes < report.cards.bytes);
  }
  for (const n of [1, 3, 12]) {
    const ids = designs
      .slice(0, n)
      .map((p) => p.id)
      .reverse();
    await measure('contact ' + n, async () => {
      const result = await sql.quoteCards(db, ids);
      assert.deepEqual(
        result.products.map((p) => p.id),
        ids,
      );
      return result;
    });
    assert(report['contact ' + n].rows < report.cards.rows && report['contact ' + n].bytes < report.cards.bytes);
  }
  const ids = designs.slice(0, 3).map((p) => p.id);
  const total = async () => (await sql.shopTaxonomy(db)).rows.reduce((sum, row) => sum + row.total, 0);
  assert.equal(await total(), designs.length);
  await raw.batch([
    raw.prepare("UPDATE shop_products SET details=json_set(details,'$.status','draft') WHERE id=?").bind(ids[0]),
    raw.prepare("UPDATE shop_products SET details=json_set(details,'$.price',0) WHERE id=?").bind(ids[1]),
    raw.prepare("UPDATE shop_products SET details=json_set(details,'$.price',NULL) WHERE id=?").bind(ids[2]),
    raw.prepare('UPDATE shop_state SET revision=revision+1,token=?').bind(crypto.randomUUID()),
  ]);
  assert.equal(await total(), designs.length - 1);
  const result = await sql.quoteCards(db, ids);
  assert.deepEqual(
    (await sql.recentCards(db, ids)).products.map((p) => p.id),
    ids.slice(1),
  );
  assert.deepEqual(
    (await sql.historyCards(db, ids)).products.map((p) => p.id),
    ids.slice(1),
  );
  assert.equal(result.products[0], null);
  assert.equal(result.products[1].price, 0);
  assert.equal(result.products[2].price, null);
  assert(!(await sql.shopSitemap(db)).ids.includes(ids[0]));
  console.table(report);
  mkdirSync('.astro', { recursive: true });
  writeFileSync('.astro/shop-cost.json', JSON.stringify({ fixture: designs.length, revision: 0, report }, null, 2));
} finally {
  await close?.();
}
