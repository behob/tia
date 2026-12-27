import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { salesDesk, exportCustomer, parseExportRequest } from '../src/lib/shop/salesDesk.ts';
test('sales desk protects revisions, reports expiry and restricts customer exports', async (t) => {
  const db = await localD1(t);
  const reference = crypto.randomUUID();
  const lead = {
    reference,
    revision: 0,
    status: 'confirmed',
    quotation: 'sent',
    date: '2027-01-01',
    owner: 'Studio A',
    closing: '2027-01-15',
    probability: '25',
    value: '1000',
  };
  await db
    .prepare("INSERT INTO enquiries(reference,received,designs) VALUES(?,'2026-12-01','[]')")
    .bind(reference)
    .run();
  for (const patch of [{ probability: '101' }, { closing: '2027-02-30' }, { owner: 'x'.repeat(61) }])
    assert.equal(await writeLead(db, { ...lead, ...patch }), 400);
  assert.equal(await writeLead(db, lead), 200);
  assert.equal(await writeLead(db, { ...lead, owner: 'Other' }), 409);
  assert.equal((await db.prepare('SELECT owner FROM lead_plan').first()).owner, 'Studio A');
  assert.equal((await db.prepare('SELECT count(*) n FROM lead_history').first()).n, 2);
  const first = await salesDesk(db, '2027-01-01');
  assert.deepEqual(first.months, [{ month: '2027-01', deals: 1, gross: 100000, weighted: 25000 }]);
  assert.equal((await salesDesk(db, '2027-01-16')).summary.slipped, 1);
  await db.prepare("INSERT INTO crm_details VALUES(?,'Sample','1234567','','','')").bind(reference).run();
  const data = new FormData();
  data.set('reference', reference);
  data.set('revision', '1');
  assert.equal(parseExportRequest(data), null);
  assert.equal(await exportCustomer(db, data), null);
  data.set('confirm', 'export-one');
  assert.deepEqual(parseExportRequest(data), { reference, revision: 1 });
  const customer = await exportCustomer(db, data);
  assert.equal(customer.name, 'Sample');
  assert.equal(customer.photo_count, 0);
  assert(!('crm_write' in customer || 'value_fils' in customer));
  await db
    .prepare(
      "INSERT INTO studio_quotes(reference,version,issued,expires,items,discount,total) VALUES(?,1,'2026-12-01','2027-01-08','[]',0,100000)",
    )
    .bind(reference)
    .run();
  assert.equal(await exportCustomer(db, data), null);
  assert.equal((await salesDesk(db, '2027-01-01')).summary.expiring, 1);
  assert.equal((await salesDesk(db, '2027-01-09')).summary.expired, 1);
  assert.equal(await writeLead(db, { ...lead, revision: 2, quotation: 'accepted' }), 200);
  assert.equal((await salesDesk(db, '2027-01-09')).summary.expired, 0);
  assert.equal(await writeLead(db, { ...lead, revision: 3, status: 'closed', reason: 'budget' }), 200);
  assert.equal((await salesDesk(db, '2027-01-01')).months.length, 0);
});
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

test('entry totals are separate from lead outcomes and reject private paths', async (t) => {
  const db = await localD1(t);
  const { recordEntry, entryReport, outcomeReport, rate } = await import('../src/lib/shop/outcomes.ts');
  const { entryPage } = await import('../src/lib/entryPages.ts');
  const today = dubaiDay();
  assert.equal(entryPage('/shop/p/private-id/'), '/shop/p/*');
  assert.equal(entryPage('/services/architectural-design/'), '/services/architectural-design');
  assert.equal(entryPage('/unknown/secret'), 'Other');
  for (const path of ['/contact?email=test', '/admin', '/shop/p/123', '/services/unknown', '/contact#test'])
    assert.equal(await recordEntry(db, path, 'visit'), false);
  assert.equal(await recordEntry(db, '/', 'purchase'), false);
  for (const signal of ['visit', 'enquiry_start', 'enquiry_exit', 'enquiry', 'whatsapp'])
    assert(await recordEntry(db, '/', signal));
  const entries = await entryReport(db, today);
  assert.deepEqual(entries, [{ page: '/', visits: 1, starts: 1, exits: 1, sent: 1, chats: 1 }]);
  await db
    .prepare(
      `INSERT INTO enquiries(reference,received,designs,status,quotation,value_fils,studio_path) VALUES
 ('one',?1,'["wall","wall","desk"]','won','sent',12345,'/services/architectural-design/'),
 ('two',date(?1,'-29 days'),'["wall"]','confirmed','negotiating',null,null),
 ('three',date(?1,'-30 days'),'[]','won','sent',999,null),
 ('four',?1,'[]','won','',null,null),('five',?1,'[]','closed','',null,null)`,
    )
    .bind(today)
    .run();
  const rows = await outcomeReport(db, today);
  assert.deepEqual(
    rows.find((r) => r.kind === 'channel'),
    {
      kind: 'channel',
      label: 'form',
      leads: 4,
      qualified: 3,
      won: 2,
      quoted: 2,
      accepted: 0,
      quoteWins: 1,
      value: 12345,
      valued: 1,
    },
  );
  assert.equal(rows.find((r) => r.kind === 'studio').leads, 1);
  assert.equal(rows.find((r) => r.label === 'wall').leads, 2);
  assert.equal(rows.find((r) => r.label === 'desk').won, 1);
  assert.equal(rate(1, 2), '50.0%');
  assert.equal(rate(0, 0), '\u2014');
});

test('accepted quotations are explicit and protected by the lead revision', async (t) => {
  const db = await localD1(t);
  const { outcomeReport } = await import('../src/lib/shop/outcomes.ts');
  const reference = crypto.randomUUID();
  await db
    .prepare("INSERT INTO enquiries(reference,received,designs) VALUES(?,?,'[]')")
    .bind(reference, dubaiDay())
    .run();
  const lead = { reference, revision: 0, status: 'confirmed', quotation: 'accepted', date: '' };
  assert.equal(await writeLead(db, lead), 200);
  assert.equal(await writeLead(db, { ...lead, quotation: 'sent' }), 409);
  const [row] = await outcomeReport(db, dubaiDay());
  assert.equal(row.accepted, 1);
  assert.equal(row.won, 0);
  assert.equal((await monthlyReport(db))[0].outstanding, 0);
  assert.equal(await writeLead(db, { ...lead, revision: 1, quotation: 'negotiating' }), 200);
  assert.equal((await outcomeReport(db, dubaiDay()))[0].accepted, 0);
  assert.equal((await monthlyReport(db))[0].outstanding, 1);
});

test('only known sector and original project paths get individual entry keys', async () => {
  const { entryPage, detailPages, validEntry } = await import('../src/lib/entryPages.ts');
  const expected = ['sectors', 'portfolio'].flatMap((group) => {
    const dir = 'src/content/' + group + '/';
    return readdirSync(dir)
      .filter((file) => file.endsWith('.json'))
      .map((file) => {
        if (group === 'sectors') return '/spaces/' + file.slice(0, -5);
        const project = JSON.parse(readFileSync(dir + file, 'utf8'));
        return project.listingGroup === 'legacy' ? '/portfolio-details' : '/portfolio/' + project.slug;
      });
  });
  assert.deepEqual([...detailPages].sort(), expected.sort());
  for (const page of expected) {
    assert.equal(entryPage(page + '/'), page);
    assert(validEntry(page, 'visit'));
    assert(!validEntry(page + '?email=private', 'visit'));
    assert(!validEntry(page + '/visitor-id', 'enquiry'));
  }
  assert.equal(entryPage('/spaces/private'), '/spaces/*');
  assert.equal(entryPage('/portfolio/new-project'), '/portfolio/*');
});

test('completed discovery reconciles daily totals at Dubai midnight and preserves grouped history', async (t) => {
  const db = await localD1(t);
  const { completedDiscovery, recordEntry } = await import('../src/lib/shop/outcomes.ts');
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T19:59:59Z') });
  const initial = await completedDiscovery(db, dubaiDay());
  assert.equal(initial.firstDay, null);
  assert(initial.periods.every((p) => !p.entries.length && p.totals === null && p.quality === null));
  for (const [day, page, signal, count] of [
    ['2026-11-01', '/', 'visit', 99],
    ['2026-11-02', '/spaces/*', 'visit', 2],
    ['2026-12-01', '/spaces/*', 'visit', 3],
    ['2026-12-01', '/shop', 'search_empty', 4],
    ['2026-12-01', '/shop', 'search_submitted_empty', 3],
    ['2026-12-01', '/shop', 'search_recovered', 2],
    ['2026-12-01', '/shop', 'search_alternative', 1],
    ['2026-12-02', '/portfolio/*', 'visit', 6],
    ['2026-12-12', '/spaces/villas', 'visit', 7],
    ['2026-12-30', '/spaces/villas', 'visit', 8],
    ['2026-12-30', '/shop', 'search_hit', 9],
  ])
    await db.prepare('INSERT INTO entry_counts VALUES(?,?,?,?)').bind(day, page, signal, count).run();
  for (const signal of ['visit', 'enquiry_start', 'enquiry_exit', 'enquiry', 'whatsapp'])
    assert(await recordEntry(db, '/portfolio-details', signal));
  assert(await recordEntry(db, '/shop', 'search_enquiry'));
  assert(!(await completedDiscovery(db, dubaiDay())).periods[0].entries.some((r) => r.page === '/portfolio-details'));
  t.mock.timers.tick(1000);
  assert(await recordEntry(db, '/shop', 'search_empty'));
  assert(await recordEntry(db, '/', 'visit'));
  const {
    firstDay,
    periods: [recent, previous],
  } = await completedDiscovery(db, dubaiDay());
  assert.equal(firstDay, '2026-12-12');
  assert.deepEqual(
    [recent.start, recent.end, previous.start, previous.end],
    ['2026-12-02', '2026-12-31', '2026-11-02', '2026-12-01'],
  );
  assert.deepEqual(
    previous.entries.map((r) => [r.page, r.visits]),
    [['/spaces/*', 5]],
  );
  assert.deepEqual(
    recent.entries.map((r) => [r.page, r.visits]),
    [
      ['/portfolio-details', 1],
      ['/spaces/villas', 15],
      ['/portfolio/*', 6],
    ],
  );
  assert.deepEqual(recent.entries[0], {
    page: '/portfolio-details',
    visits: 1,
    starts: 1,
    exits: 1,
    sent: 1,
    chats: 1,
  });
  assert.deepEqual(recent.totals, { visits: 22, starts: 1, exits: 1, sent: 1, chats: 1 });
  assert.deepEqual(previous.totals, { visits: 5, starts: 0, exits: 0, sent: 0, chats: 0 });
  assert.deepEqual(recent.quality, {
    searches: 9,
    empty: 0,
    enquiries: 1,
    submittedEmpty: 0,
    recovered: 0,
    alternatives: 0,
  });
  assert.deepEqual(previous.quality, {
    searches: 4,
    empty: 4,
    enquiries: 0,
    submittedEmpty: 3,
    recovered: 2,
    alternatives: 1,
  });
});

test('shop search counts stay separate from landing totals', async (t) => {
  const db = await localD1(t);
  const { recordEntry, entryReport, searchQuality } = await import('../src/lib/shop/outcomes.ts');
  for (const signal of [
    'search_hit',
    'search_empty',
    'search_enquiry',
    'search_submitted_empty',
    'search_recovered',
    'search_alternative',
  ]) {
    assert(await recordEntry(db, '/shop', signal));
    assert.equal(await recordEntry(db, '/contact', signal), false);
  }
  assert.equal(await recordEntry(db, '/contact', 'search_hit'), false);
  assert.equal(await recordEntry(db, '/shop', 'search_walnut'), false);
  assert.deepEqual(await searchQuality(db, dubaiDay()), {
    searches: 2,
    empty: 1,
    enquiries: 1,
    submittedEmpty: 1,
    recovered: 1,
    alternatives: 1,
  });
  assert.deepEqual(await entryReport(db, dubaiDay()), []);
});
test('visual filters intersect, ignore unknown values and rank partial matches', async () => {
  const { chooseLooks, matchesLook, alternatives } = await import('../src/lib/shop/facets.ts');
  const filters = chooseLooks(new URLSearchParams('material=wood&finish=dark&style=curves'));
  const item = { name: 'Black arch', material: 'Walnut' };
  assert(matchesLook(item, filters));
  assert(!matchesLook({ ...item, material: 'Glass' }, filters));
  assert.equal(chooseLooks(new URLSearchParams('style=unknown')).length, 0);
  const glass = { name: 'Glass frame' };
  assert.deepEqual(alternatives([glass, item], 'black arch panel'), [item]);
  assert.deepEqual(alternatives([glass, item], 'zzzauditmissing'), []);
  assert.deepEqual(alternatives([glass, item], 'walnut unknown'), [item]);
  assert.deepEqual(alternatives([glass, item], 'glass black arch'), [item, glass]);
  assert.deepEqual(alternatives([{ name: 'Bedroom' }, item], 'غرف نوم missing'), [{ name: 'Bedroom' }]);
});
test('catalogue phrases keep unrelated terms, references and narrow searches intact', async () => {
  const { searchTokens, searchMatcher } = await import('../src/lib/shop/catalogue.ts');
  assert.deepEqual(searchTokens('غُرَف النَّوْم Walnut ٠١٠٠١'), ['bedroom', 'walnut', '01001']);
  assert.deepEqual(searchTokens('glass kitchens bathrooms'), ['glass', 'kitchen', 'bathroom']);
  assert.deepEqual(searchTokens('غرفة جلوس'), ['غرفة', 'جلوس']);
  assert(searchMatcher('spa bathrooms')('Spa bathroom'));
  assert(!searchMatcher('spa bathrooms')('Bathroom vanity'));
  assert(!searchMatcher('غرفة نوم unknown')('Bedroom'));
  assert(!searchMatcher('!!!')('Kitchen'));
});
