import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { getPlatformProxy } from 'wrangler';
import { restoreDatabase } from './restore.mjs';

const parent = resolve('.astro');
mkdirSync(parent, { recursive: true });
const root = mkdtempSync(join(parent, 'tia-restore-'));
const cli = resolve('node_modules/wrangler/wrangler-dist/cli.js');
const local = (...args) =>
  execFileSync(process.execPath, [cli, 'd1', ...args, 'SHOP_DB', '--local'], {
    cwd: root,
    stdio: 'pipe',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
const image = (background) =>
  sharp({ create: { width: 8, height: 8, channels: 3, background } })
    .webp()
    .toBuffer();
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const customer = await image('#114466');
const studio = await image('#882244');

async function rehearseMediaRestore() {
  const proxy = await getPlatformProxy({
    remoteBindings: false,
    configPath: join(root, 'wrangler.json'),
    persist: { path: join(root, 'media') },
  });
  try {
    const bucket = proxy.env.SHOP_MEDIA;
    const files = new Map([
      ['designs/sample.webp', await image('#cccccc')],
      ['uploads/sample.webp', await image('#dddddd')],
      ['uploads/sample-sm.webp', await image('#eeeeee')],
    ]);
    const verify = async () => {
      for (const [key, bytes] of files) {
        const object = await bucket.get(key);
        assert(object, 'Missing media ' + key);
        assert.equal(object.httpMetadata.contentType, 'image/webp');
        assert.equal(digest(Buffer.from(await object.arrayBuffer())), digest(bytes), 'Damaged media ' + key);
      }
    };
    const options = { httpMetadata: { contentType: 'image/webp' } };
    for (const [key, bytes] of files) await bucket.put(key, bytes, options);
    await verify();
    await bucket.delete('uploads/sample-sm.webp');
    await assert.rejects(verify, /Missing media uploads\/sample-sm/);
    await bucket.put('uploads/sample-sm.webp', files.get('uploads/sample.webp'), options);
    await assert.rejects(verify, /Damaged media uploads\/sample-sm/);
    await bucket.put('uploads/sample-sm.webp', files.get('uploads/sample-sm.webp'), options);
    await verify();
  } finally {
    await proxy.dispose();
  }
}

try {
  // Local export uses the config's default state directory and has no --persist-to flag.
  cpSync('migrations', join(root, 'migrations'), { recursive: true });
  writeFileSync(
    join(root, 'wrangler.json'),
    JSON.stringify({
      name: 'restore-fixture',
      r2_buckets: [{ binding: 'SHOP_MEDIA', bucket_name: 'restore-fixture' }],
      d1_databases: [{ binding: 'SHOP_DB', database_name: 'fixture', database_id: 'local-fixture' }],
    }),
  );
  local('migrations', 'apply');
  const file = join(root, 'fixture.sql');
  const exportSql = () => {
    local('export', '--output', file);
    return readFileSync(file, 'utf8');
  };
  const empty = exportSql();
  restoreDatabase(empty).close();
  local(
    'execute',
    '--command',
    `
    INSERT INTO form_reservations(reference,state) VALUES('pending-send','uncertain');
    INSERT INTO accepted_forms VALUES('sample','2026-12-01');
    INSERT INTO enquiries(reference,received,designs) VALUES('sample','2026-12-01','[]');
    INSERT INTO crm_details VALUES('sample','Fixture','','','','');
    INSERT INTO crm_photos VALUES('private','sample',X'${customer.toString('hex')}');
    INSERT INTO studio_pages(path,content,revision,state) VALUES('/portfolio/example/','{}',1,'draft');
    INSERT INTO studio_images(path,field,id,photo,width,height)
      VALUES('/portfolio/example/','heroImage','hero',X'${studio.toString('hex')}',8,8);
    INSERT INTO studio_quotes(reference,version,issued,expires,items,discount,total) VALUES
      ('sample',1,'2026-12-01','2026-12-30','[{"description":"Panel","quantity":1,"unit":2500}]',0,2500),
      ('sample',2,'2026-12-02','2026-12-30','[{"description":"Panel","quantity":2,"unit":2500}]',0,5000);
  `,
  );
  const sql = exportSql();
  const verify = (changes = '') => {
    const db = restoreDatabase(sql + '\n' + changes);
    try {
      assert.equal(
        db.prepare("SELECT count(*) AS n FROM accepted_forms WHERE reference='sample' AND received='2026-12-01'").get()
          .n,
        1,
        'Accepted receipt',
      );
      assert.deepEqual(
        db
          .prepare('SELECT version,total FROM studio_quotes ORDER BY version')
          .all()
          .map((r) => [r.version, r.total]),
        [
          [1, 2500],
          [2, 5000],
        ],
        'Quotation revisions',
      );
      assert.equal(
        db.prepare("SELECT state FROM form_reservations WHERE reference='pending-send'").get()?.state,
        'uncertain',
        'Missing uncertain send',
      );
      assert.equal(db.prepare('SELECT revision FROM enquiries').get().revision, 2);
      assert.equal(
        db.prepare("SELECT count(*) AS n FROM lead_history WHERE reference='sample'").get().n,
        2,
        'Lead quote history',
      );
      for (const [table, bytes] of [
        ['crm_photos', customer],
        ['studio_files', studio],
      ]) {
        const rows = db.prepare('SELECT photo FROM ' + table).all();
        assert.equal(rows.length, 1);
        assert(digest(rows[0].photo) === digest(bytes), 'Photo mismatch in ' + table);
      }
    } finally {
      db.close();
    }
  };
  verify();
  assert.throws(() => verify("DELETE FROM d1_migrations WHERE name LIKE '0012%';"), /missing 0012/);
  assert.throws(
    () => verify('DROP VIEW studio_usage; CREATE TABLE studio_usage(path,state);'),
    /Missing view studio_usage/,
  );
  assert.throws(() => verify('UPDATE studio_quotes SET total=1;'), /Quotation total mismatch/);
  assert.throws(() => verify("UPDATE studio_quotes SET items='[]';"), /Invalid quotation lines/);
  assert.throws(() => verify('DROP TRIGGER studio_quote_saved;'), /studio_quote_saved/);
  assert.throws(() => verify('DELETE FROM accepted_forms;'), /Accepted receipt/);
  assert.throws(() => verify('DROP TRIGGER form_receipt_saved;'), /form_receipt_saved/);
  assert.throws(() => verify('DELETE FROM form_reservations;'), /Missing uncertain send/);
  assert.throws(
    () => verify("UPDATE d1_migrations SET name='0020_other.sql' WHERE name LIKE '0020%';"),
    /missing 0020/,
  );
  assert.throws(() => verify("INSERT INTO d1_migrations(name) VALUES('0022_future.sql');"), /Unsupported snapshot/);
  assert.throws(() => verify('ALTER TABLE enquiries DROP COLUMN requested_lines;'), /requested_lines/);
  assert.throws(() => verify('DROP TABLE entry_counts;'), /entry_counts/);
  assert.throws(() => verify('DROP TABLE accepted_quotes;'), /accepted_quotes/);
  assert.throws(() => verify('DROP TABLE lead_plan;'), /lead_plan/);
  assert.throws(() => verify('DROP TABLE lead_history;'), /lead_history/);
  assert.throws(() => verify('DROP INDEX history_by_lead;'), /history_by_lead/);
  assert.throws(() => verify('DROP TRIGGER lead_stage_history;'), /lead_stage_history/);
  assert.throws(() => verify('DROP TRIGGER lead_quote_history;'), /lead_quote_history/);
  assert.throws(() => verify('DROP TABLE search_budget;'), /search_budget/);
  const v20 =
    sql + "\nDELETE FROM d1_migrations WHERE name LIKE '0021%'; ALTER TABLE enquiries DROP COLUMN requested_lines;";
  restoreDatabase(v20).close();
  const v19 =
    v20 +
    "\nDELETE FROM d1_migrations WHERE name LIKE '0020%'; DROP TRIGGER lead_quote_history; DROP TRIGGER lead_stage_history; DROP INDEX history_by_lead; DROP TABLE lead_history; DROP TABLE lead_plan; DROP TABLE accepted_quotes; DROP TABLE entry_counts;";
  restoreDatabase(v19).close();
  const v18 = v19 + "\nDELETE FROM d1_migrations WHERE name LIKE '0019%'; DROP TABLE search_budget;";
  restoreDatabase(v18).close();
  const prior =
    v18 +
    "\nDELETE FROM d1_migrations WHERE name LIKE '0018%'; DROP TRIGGER form_receipt_saved; DROP TABLE form_reservations;";
  restoreDatabase(prior).close();
  assert.throws(
    () => restoreDatabase(prior + "DELETE FROM d1_migrations WHERE name LIKE '0017%'; DROP TABLE studio_quotes;"),
    /0016/,
  );
  assert.throws(() => verify('DELETE FROM studio_quotes WHERE version=1;'), /Quotation revisions/);
  assert.throws(() => verify("UPDATE crm_photos SET photo=X'00';"), /Photo mismatch in crm_photos/);
  assert.throws(() => verify("UPDATE studio_images SET photo=X'01';"), /Photo mismatch in studio_files/);
  await rehearseMediaRestore();
  console.log('Restore passed for local D1 exports, schema and data loss checks, and local R2 media repair.');
} finally {
  assert.equal(dirname(root), parent);
  assert(root.startsWith(join(parent, 'tia-restore-')));
  rmSync(root, { recursive: true, force: true, maxRetries: 5 });
}
