import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { getPlatformProxy, unstable_splitSqlQuery } from 'wrangler';
import { handleForm } from '../src/lib/formHandlers.ts';
import { markUncertain, reserveForm } from '../src/lib/formReservations.ts';

test('overlapping submissions with one reference send and record only one enquiry', async (t) => {
  // Keep local D1 independent of the shared Wrangler dev registry and its permissions.
  const registry = mkdtempSync(join(tmpdir(), 'tia-forms-'));
  const previous = process.env.CLOUDFLARE_DEV_REGISTRY_PATH;
  process.env.CLOUDFLARE_DEV_REGISTRY_PATH = registry;
  let proxy;
  t.after(async () => {
    if (previous === undefined) delete process.env.CLOUDFLARE_DEV_REGISTRY_PATH;
    else process.env.CLOUDFLARE_DEV_REGISTRY_PATH = previous;
    await proxy?.dispose();
    rmSync(registry, { recursive: true, force: true });
  });
  proxy = await getPlatformProxy({
    configPath: 'scripts/wrangler.forms.json',
    persist: { path: join(registry, 'state') },
    remoteBindings: false,
  });
  const db = proxy.env.SHOP_DB;
  for (const file of readdirSync('migrations')
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    const sql = readFileSync('migrations/' + file, 'utf8');
    await db.batch(unstable_splitSqlQuery(sql).map((statement) => db.prepare(statement)));
  }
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
  const submit = (token, ref = reference, mail = env.CONTACT_MAIL, save = capture) =>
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
      (id) => reserveForm(db, id),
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
});
