import { readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

export function restoreDatabase(sql) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(sql);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0, 'Foreign key check failed');
    const objects = new Map(
      db
        .prepare('SELECT name,type FROM sqlite_schema')
        .all()
        .map((row) => [row.name, row.type]),
    );
    const version = objects.has('d1_migrations')
      ? db
          .prepare(
            "SELECT max(substr(name,1,4)) AS version FROM d1_migrations WHERE name GLOB '[0-9][0-9][0-9][0-9]_*.sql'",
          )
          .get().version
      : null;
    assert(version >= '0017', 'Expected studio schema 0017 or later. Snapshot version ' + (version || 'unknown'));
    assert(version <= '0021', 'Unsupported snapshot version ' + version);
    const applied = new Set(
      db
        .prepare('SELECT name FROM d1_migrations')
        .all()
        .map((row) => row.name),
    );
    const files = readdirSync(new URL('../../migrations/', import.meta.url)).filter((file) => file.endsWith('.sql'));
    for (let n = 1; n <= Number(version); n++) {
      const id = String(n).padStart(4, '0');
      const expected = files.find((name) => name.startsWith(id + '_'));
      assert(expected && applied.has(expected), 'Incomplete migration ledger, missing ' + id);
    }
    if (version >= '0021') db.prepare('SELECT requested_lines FROM enquiries LIMIT 0').all();
    if (version >= '0020') {
      for (const query of [
        'SELECT day,page,signal,count FROM entry_counts',
        'SELECT reference FROM accepted_quotes',
        'SELECT reference,owner,closing,probability,review FROM lead_plan',
        'SELECT id,reference,occurred,event FROM lead_history',
      ])
        db.prepare(query + ' LIMIT 0').all();
      assert.equal(objects.get('history_by_lead'), 'index', 'Missing index history_by_lead');
      for (const name of ['lead_stage_history', 'lead_quote_history'])
        assert.equal(objects.get(name), 'trigger', 'Missing trigger ' + name);
    }
    if (version >= '0019') db.prepare('SELECT month,used FROM search_budget LIMIT 0').all();
    if (version >= '0018') {
      assert.equal(objects.get('form_receipt_saved'), 'trigger', 'Missing trigger form_receipt_saved');
      db.prepare('SELECT reference,started,state FROM form_reservations LIMIT 0').all();
    }
    for (const name of ['studio_quote_saved', 'enquiry_demand'])
      assert.equal(objects.get(name), 'trigger', 'Missing trigger ' + name);
    for (const name of ['studio_files', 'studio_usage'])
      assert.equal(objects.get(name), 'view', 'Missing view ' + name);
    // Compile against empty tables too. Fresh installations need no customer records.
    for (const query of [
      'SELECT reference,received FROM accepted_forms',
      'SELECT reference,studio_path,revision,value_fils FROM enquiries',
      'SELECT reference,version,items,total FROM studio_quotes',
      'SELECT reference,name FROM crm_details',
      'SELECT reference,photo FROM crm_photos',
      'SELECT state,previous_text FROM studio_pages',
      'SELECT id,photo FROM studio_files',
      'SELECT path,state FROM studio_usage',
    ])
      db.prepare(query + ' LIMIT 0').all();
    // A later revision cannot exist without every earlier version for the same enquiry.
    assert(
      !db
        .prepare(
          'SELECT 1 FROM studio_quotes GROUP BY reference HAVING min(version) <> 1 OR max(version) <> count(*) LIMIT 1',
        )
        .get(),
      'Quotation revisions are incomplete',
    );
    const quotes = db.prepare('SELECT items,discount,total FROM studio_quotes');
    for (const row of quotes.iterate()) {
      const items = JSON.parse(row.items);
      assert(Array.isArray(items) && items.length > 0 && items.length <= 30, 'Invalid quotation lines');
      let subtotal = 0;
      for (const item of items) {
        assert(
          Number.isInteger(item?.quantity) && item.quantity >= 1 && item.quantity <= 9999,
          'Invalid quotation quantity',
        );
        assert(Number.isSafeInteger(item.unit) && item.unit >= 0, 'Invalid quotation price');
        subtotal += item.quantity * item.unit;
      }
      assert(subtotal <= 99999999999 && subtotal - row.discount === row.total, 'Quotation total mismatch');
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
