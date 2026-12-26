import assert from 'node:assert/strict';
import { localD1 } from './local-d1.mjs';
import test from 'node:test';
import { handleForm } from '../src/lib/formHandlers.ts';
import { markUncertain, reserveForm } from '../src/lib/formReservations.ts';

test('overlapping submissions with one reference send and record only one enquiry', async (t) => {
  const db = await localD1(t);
  const reference = crypto.randomUUID();
  const tokens = [];
  const provider = Promise.withResolvers();
  let sends = 0;
  const env = {
    CONTACT_EMAIL: 'info@tiadecors.com',
    CONTACT_SENDER_EMAIL: 'sender@example.test',
    TURNSTILE_SECRET_KEY: 'test-only',
    CONTACT_MAIL: {
      send() {
        sends++;
        return provider.promise;
      },
    },
  };
  const verify = async (_, { body }) => {
    tokens.push(body.get('response'));
    return Response.json({ success: true, hostname: 'example.test' });
  };
  const capture = async (ref) => {
    await db.prepare("INSERT INTO accepted_forms VALUES(?, '2026-12-01')").bind(ref).run();
    await db.prepare("INSERT INTO enquiries(reference,received,designs) VALUES(?, '2026-12-01','[]')").bind(ref).run();
  };
  const submit = (
    token,
    ref = reference,
    mail = env.CONTACT_MAIL,
    save = capture,
    reserve = (id) => reserveForm(db, id),
  ) =>
    handleForm(
      new Request('https://example.test/api/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://example.test' },
        body: JSON.stringify({
          reference: ref,
          fullname: 'A Visitor',
          phone: '+971500000000',
          email: 'visitor@example.test',
          message: 'Please discuss a living room project.',
          'cf-turnstile-response': token,
        }),
      }),
      { ...env, CONTACT_MAIL: mail },
      verify,
      save,
      reserve,
      (id) => markUncertain(db, id),
    );

  // Keep the winner in flight until the other request has completed its reservation attempt.
  const requests = [submit('first'), submit('second')];
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No reservation response after 10s (${sends} sends)`)), 10_000);
  });
  const conflict = await Promise.race([...requests, deadline]).finally(() => {
    clearTimeout(timer);
    provider.resolve({ messageId: 'mock' });
  });
  const responses = await Promise.all(requests);
  assert.deepEqual(tokens.sort(), ['first', 'second']);
  assert.equal(sends, 1, 'A concurrent retry must not trigger another provider send');
  assert.equal(conflict.status, 409);
  assert.match(await conflict.text(), /still being processed/);
  assert.equal(responses.filter((response) => response.status === 200).length, 1);
  const retry = await submit('third');
  assert.equal(retry.status, 409);
  assert.match(await retry.text(), /already accepted/);
  assert.equal(sends, 1);
  for (const table of ['accepted_forms', 'enquiries'])
    assert.equal(await db.prepare('SELECT reference FROM ' + table).first('reference'), reference);
  assert.equal(await db.prepare("SELECT sum(count) AS n FROM design_demand WHERE event='sent'").first('n'), 1);
  assert.equal(await db.prepare('SELECT * FROM form_reservations').first(), null);

  // Neither a rejected promise nor a missing message ID proves delivery was impossible.
  for (const send of [async () => Promise.reject(new Error('provider')), async () => ({})]) {
    const id = crypto.randomUUID();
    assert.equal((await submit('failed', id, { send })).status, 502);
    assert.equal(await reserveForm(db, id), 'uncertain');
    assert.equal((await submit('repeat', id)).status, 409);
  }
  const stale = crypto.randomUUID();
  await db.prepare('INSERT INTO form_reservations(reference,started) VALUES(?,0)').bind(stale).run();
  assert.equal(await reserveForm(db, stale), 'uncertain');
  assert.equal(sends, 1);

  const lost = crypto.randomUUID();
  assert.equal(
    (
      await submit('lost', lost, env.CONTACT_MAIL, async () => {
        throw new Error('offline');
      })
    ).status,
    200,
  );
  assert.equal((await submit('again', lost)).status, 409);
  assert.equal(sends, 2);
  await db.prepare('DELETE FROM accepted_forms').run();
  assert.equal(await reserveForm(db, reference), 'accepted', 'Existing form leads also prevent resends');

  // Simulate an outage after the primary has already committed a reservation.
  const interrupted = crypto.randomUUID();
  const lostWriteResponse = {
    prepare(sql) {
      const statement = db.prepare(sql);
      if (!sql.startsWith('INSERT')) return statement;
      return {
        bind: (id) => ({
          async run() {
            await statement.bind(id).run();
            throw new Error('Lost write acknowledgement');
          },
        }),
      };
    },
  };
  assert.equal(await reserveForm(lostWriteResponse, interrupted), 'uncertain');
  const failedStatusRead = {
    prepare(sql) {
      if (sql.startsWith('SELECT')) throw new Error('Failed status read');
      return db.prepare(sql);
    },
  };
  assert.equal(await reserveForm(failedStatusRead, interrupted), 'uncertain');

  // Availability policy: two retries can both send if no reservation can be read or written.
  let outageSends = 0;
  const outage = crypto.randomUUID();
  const unavailable = async () => {
    throw new Error('D1 offline');
  };
  const mail = { send: async () => ({ messageId: String(++outageSends) }) };
  const replies = await Promise.all(
    ['retry-a', 'retry-b'].map((token) => submit(token, outage, mail, unavailable, unavailable)),
  );
  assert.deepEqual(
    replies.map((r) => r.status),
    [200, 200],
  );
  assert.equal(outageSends, 2);
});

test('inbox lookup spans pages and never offers recovery for unknown or linked references', async (t) => {
  const { receiptView, receiptLimit } = await import('../src/lib/shop/recovery.ts');
  const { writeLead } = await import('../src/lib/shop/pipeline.ts');
  const db = await localD1(t);
  const ref = crypto.randomUUID();
  await db.prepare("INSERT INTO accepted_forms VALUES (?, '2025-01-01')").bind(ref).run();
  await db.batch(
    Array.from({ length: receiptLimit }, () =>
      db.prepare("INSERT INTO accepted_forms VALUES (?, '2026-01-01')").bind(crypto.randomUUID()),
    ),
  );
  assert.equal((await receiptView(db, 2, null)).results[0].reference, ref);
  for (const invalid of ['', ref.slice(0, 8), ref + 'x', 'not a reference'])
    assert.equal((await receiptView(db, 1, invalid)).state, 'invalid');
  assert.equal((await receiptView(db, 1, crypto.randomUUID())).state, 'absent');
  const result = await receiptView(db, 1, ref.toUpperCase());
  assert.equal(result.state, 'recoverable');
  assert.deepEqual(result.results, [{ reference: ref, received: '2025-01-01', source: null }]);
  assert.equal(await writeLead(db, { recover: true, reference: ref }), 200);
  assert.deepEqual(await receiptView(db, 1, ref), { state: 'existing', reference: ref, source: 'form', results: [] });
  assert.equal(await writeLead(db, { recover: true, reference: ref }), 409);
  assert.equal((await db.prepare("SELECT sum(count) AS n FROM design_demand WHERE event='sent'").first()).n, 1);
});

test('recovery pages and uncertain deliveries stay separate', async (t) => {
  const { unmatchedReceipts, unresolvedSends } = await import('../src/lib/shop/recovery.ts');
  const db = await localD1(t);
  await db.batch(
    Array.from({ length: 26 }, (_, i) =>
      db.prepare("INSERT INTO accepted_forms VALUES(?, '2026-12-21')").bind(String(100 + i)),
    ),
  );
  const first = (await unmatchedReceipts(db, 1)).results;
  const second = (await unmatchedReceipts(db, 2)).results;
  assert.equal(first.length, 26);
  assert.equal(second.length, 1);
  assert.equal(second[0].reference, '100');
  assert.deepEqual(first[25], second[0]);
  await db
    .prepare(
      "INSERT INTO form_reservations VALUES ('fresh',unixepoch(),'pending'),('stale',0,'pending'),('unknown',unixepoch(),'uncertain')",
    )
    .run();
  assert.deepEqual(
    (await unresolvedSends(db)).results.map((row) => row.reference),
    ['stale', 'unknown'],
  );
  await db.prepare("INSERT INTO accepted_forms VALUES('unknown','2026-12-21')").run();
  assert.equal((await unresolvedSends(db)).results.length, 1);
});
