import assert from 'node:assert/strict';
import test from 'node:test';
import { localD1 } from './local-d1.mjs';
import { dubaiDay, recordConversion } from '../src/lib/conversions.ts';
import { monthlyReport, writeLead } from '../src/lib/shop/pipeline.ts';
import { recordAction, salesReport } from '../src/lib/shop/sales.ts';

test('Dubai receipt months, recovery, distinct channels and rolling periods', async (t) => {
  const db = await localD1(t);
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T19:59:59Z') });
  assert.equal(dubaiDay(), '2026-12-31');
  const [won, missing, general, chat, crm] = Array.from({ length: 5 }, () => crypto.randomUUID());
  const receipt = (ref) => db.prepare('INSERT OR IGNORE INTO accepted_forms VALUES (?,?)').bind(ref, dubaiDay()).run();
  const form = (ref) =>
    db
      .prepare("INSERT OR IGNORE INTO enquiries(reference,received,designs) VALUES (?,?,'[]')")
      .bind(ref, dubaiDay())
      .run();
  await recordConversion(db, 'enquiry_start', '/contact');
  await recordConversion(db, 'enquiry_exit', '/contact');
  for (let i = 0; i < 2; i++) {
    await receipt(won);
    await form(won);
    await recordConversion(db, 'whatsapp', '/contact');
    await recordAction(db, 'chat-contact', '*');
  }
  await receipt(missing);
  t.mock.timers.tick(1000);
  assert.equal(dubaiDay(), '2027-01-01');
  await form(general);
  const counts = async () => {
    const data = await salesReport(db);
    return Object.fromEntries([...data.summary, ...data.reconciliation].map((r) => [r.label, r.current]));
  };
  const report = await salesReport(db);
  assert.deepEqual(
    report.periods.map(({ start, end }) => [start, end]),
    [
      ['2026-12-03', '2027-01-01'],
      ['2026-11-03', '2026-12-02'],
    ],
  );
  assert.equal(report.tracking.find((t) => t.label === 'Receipts').first, '2026-12-31');
  const before = await counts();
  assert.equal(before['Receipts missing a form lead'], 1);
  assert.equal(before['Form leads without a receipt'], 1);
  await receipt(general);
  const recover = () => writeLead(db, { reference: missing, recover: true });
  assert.equal(await recover(), 200);
  assert.equal(await recover(), 409);
  assert.equal(await writeLead(db, { reference: chat, create: true, date: '' }), 200);
  await db
    .prepare("INSERT INTO enquiries(reference,received,designs,source) VALUES (?,?,'[]','crm')")
    .bind(crm, dubaiDay())
    .run();
  for (const [reference, status, value] of [
    [won, 'won', '1250.75'],
    [chat, 'new', '0'],
    [crm, 'new', ''],
  ]) {
    assert.equal(await writeLead(db, { reference, status, value, revision: 0, date: '', quotation: 'sent' }), 200);
  }
  const totals = await counts();
  for (const [label, expected] of Object.entries({
    'Form starts': 1,
    'Exited before confirmation': 1,
    'Acceptance receipts': 3,
    'Form enquiries': 3,
    'Receipts missing a form lead': 0,
    'Form leads without a receipt': 0,
    'Won forms': 1,
    'WhatsApp clicks': 2,
    'Site-wide WhatsApp clicks': 2,
    'WhatsApp leads logged by staff': 1,
    'CRM leads logged by staff': 1,
  }))
    assert.equal(totals[label], expected, label);
  const months = await monthlyReport(db);
  assert.deepEqual(
    months.map((m) => [m.month, m.source, m.received, m.won, m.won_value, m.open_value]),
    [
      ['2027-01', 'crm', 1, 0, null, null],
      ['2027-01', 'form', 1, 0, null, null],
      ['2027-01', 'whatsapp', 1, 0, null, 0],
      ['2026-12', 'form', 2, 1, 125075, null],
    ],
  );
  for (const offset of [29, 30, 59, 60, -1]) {
    await db
      .prepare("INSERT INTO conversion_counts VALUES(date(?,?), 'enquiry_start','/shop',1)")
      .bind(dubaiDay(), -offset + ' days')
      .run();
  }
  const starts = (await salesReport(db)).reconciliation.find((r) => r.label === 'Form starts');
  assert.deepEqual([starts.current, starts.previous], [2, 2]);
});
