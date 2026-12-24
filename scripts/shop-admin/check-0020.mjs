import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { restoreDatabase } from './restore.mjs';

const [, , file, mode] = process.argv;
assert(['pending', 'applied'].includes(mode), 'Expected a D1 SQL export path and pending or applied');
const name = '0020_outcomes_and_sales_desk.sql';
const migration = readFileSync(new URL('../../migrations/' + name, import.meta.url), 'utf8');
const expected = new DatabaseSync(':memory:');
expected.exec('CREATE TABLE enquiries(reference,status); CREATE TABLE studio_quotes(reference,version);' + migration);
const db = restoreDatabase(readFileSync(file, 'utf8'));
assert.equal(Boolean(db.prepare('SELECT 1 FROM d1_migrations WHERE name=?').get(name)), mode === 'applied');
const lookup = db.prepare('SELECT sql FROM sqlite_schema WHERE name=?');
const objects = expected
  .prepare("SELECT name,sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT IN ('enquiries','studio_quotes')")
  .all();
assert.equal(objects.length, 7);
console.log(objects.filter((o) => lookup.get(o.name)).length, 'existing objects');
if (mode === 'pending') db.exec(migration);
// Ignore formatting outside quoted SQL strings.
const tokens = (sql) => sql.match(/'(?:''|[^'])*'|\w+|[^\s]/g);
for (const o of objects) assert.deepEqual(tokens(lookup.get(o.name).sql), tokens(o.sql), o.name);
db.exec(`INSERT INTO enquiries(reference,received,designs,source) VALUES ('parity-test',CURRENT_TIMESTAMP,'[]','crm');
INSERT INTO lead_plan(reference,owner,probability) VALUES ('parity-test','Test',50);
UPDATE enquiries SET status='contacted' WHERE reference='parity-test';
INSERT INTO studio_quotes(reference,version,issued,expires,items,discount,total)
VALUES ('parity-test',1,'2026-01-01','2026-02-01','[]',0,100);`);
assert.deepEqual(
  db
    .prepare("SELECT event FROM lead_history WHERE reference='parity-test' ORDER BY id")
    .all()
    .map((row) => row.event),
  ['new to contacted', 'Estimate saved, revision 1'],
);
assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
db.close();
expected.close();
console.log('Restore, ledger, definitions, sales history and foreign keys passed in memory');
