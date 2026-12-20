import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

export function restoreDatabase(sql) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(sql);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0, 'Foreign key check failed');
    const objects = new Set(
      db
        .prepare('SELECT name FROM sqlite_schema')
        .all()
        .map((row) => row.name),
    );
    const version = objects.has('d1_migrations')
      ? db
          .prepare(
            "SELECT max(substr(name,1,4)) AS version FROM d1_migrations WHERE name GLOB '[0-9][0-9][0-9][0-9]_*.sql'",
          )
          .get().version
      : null;
    assert(version >= '0017', 'Expected studio schema 0017 or later. Snapshot version ' + (version || 'unknown'));
    for (const name of ['studio_quote_saved', 'enquiry_demand', 'studio_files', 'studio_usage'])
      assert(objects.has(name), 'Incomplete studio schema, missing ' + name);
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
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
