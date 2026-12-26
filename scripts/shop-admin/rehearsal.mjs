import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { exportSPKI, generateKeyPair, SignJWT } from 'jose';
import { dubaiDay, shiftDay } from '../../src/lib/conversions.ts';
import { salesReport } from '../../src/lib/shop/sales.ts';
import { restoreDatabase } from './restore.mjs';

const observe = process.argv.includes('--observe');
if (observe) assert(process.stdin.isTTY && process.stdout.isTTY, 'An observer and interactive terminal are required.');
const built = JSON.parse(readFileSync('dist/server/wrangler.json', 'utf8'));
const parent = resolve('.astro/studio-verification');
mkdirSync(parent, { recursive: true });
const root = mkdtempSync(resolve('.astro/studio-run-'));
const cli = resolve('node_modules/wrangler/wrangler-dist/cli.js');
const options = {
  cwd: root,
  windowsHide: true,
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
};
const d1 = (...args) =>
  execFileSync(process.execPath, [cli, 'd1', ...args, 'SHOP_DB', '--local'], {
    ...options,
    stdio: 'pipe',
  });
const today = dubaiDay();
const yesterday = shiftDay(today, -1);
const tomorrow = shiftDay(today, 1);
const receipt = '11110000-aaaa-4000-8000-000000000001';
const quote = '22220000-aaaa-4000-8000-000000000002';
const overdue = '33330000-aaaa-4000-8000-000000000003';
const closed = '44440000-aaaa-4000-8000-000000000004';
const evidence = {
  mode: observe ? 'observed' : 'automated',
  started: new Date().toISOString(),
  dubaiDay: today,
  tasks: [],
  mailAttempts: 0,
  restored: false,
  staffAcceptance: observe ? 'incomplete' : 'not observed',
};
const output = join(parent, evidence.mode + '-' + Date.now() + '.json');
const save = () => writeFileSync(output, JSON.stringify(evidence, null, 2) + '\n');
const terminal = observe ? createInterface({ input: process.stdin, output: process.stdout }) : null;
if (observe) {
  console.log('TIA studio rehearsal | Local synthetic data only | No messaging');
  console.log('Observer: read each goal aloud. Use only the supplied details. Do not enter customer data.');
  console.log('Leave this terminal open. Switch to Chromium for each task and return here to stop the timer.');
  console.log('Preparing the test dashboard...');
  save();
}
let server, browser, database;

async function task(name, goal, automate, check) {
  if (observe)
    await terminal.question(
      '\nTask ' + (evidence.tasks.length + 1) + ' of 4\n' + goal + '\nPress Enter when the participant is ready. ',
    );
  const row = { name, completed: false, seconds: 0, errors: null, help: null };
  evidence.tasks.push(row);
  save();
  const start = performance.now();
  try {
    if (observe) await terminal.question('Press Enter when they finish or stop. ');
    else await automate();
  } finally {
    row.seconds = Math.round(performance.now() - start) / 1000;
    save();
  }
  if (observe) {
    let errors, help;
    do errors = await terminal.question('Number of observed mistakes, excluding the planned conflict? ');
    while (!/^\d{1,4}$/.test(errors));
    do help = await terminal.question('Help given (none, prompt, demonstration, stopped)? ');
    while (!['none', 'prompt', 'demonstration', 'stopped'].includes(help));
    row.errors = Number(errors);
    row.help = help;
  }
  row.completed = await check();
  save();
  console.log(name, row.completed ? 'passed' : 'incomplete', row.seconds, 'seconds');
  if (!observe) assert(row.completed, name);
}

try {
  // A disposable config deliberately omits production bindings, mail and remote search.
  cpSync('migrations', join(root, 'migrations'), { recursive: true });
  writeFileSync(
    join(root, 'wrangler.json'),
    JSON.stringify({
      name: 'studio-rehearsal',
      main: resolve('dist/server', built.main),
      compatibility_date: built.compatibility_date,
      compatibility_flags: built.compatibility_flags,
      rules: built.rules,
      no_bundle: true,
      assets: { directory: resolve('dist/client'), binding: 'ASSETS' },
      d1_databases: [{ binding: 'SHOP_DB', database_name: 'fixture', database_id: 'local-fixture' }],
      r2_buckets: [{ binding: 'SHOP_MEDIA', bucket_name: 'fixture' }],
      kv_namespaces: [{ binding: 'SESSION', id: 'local-session' }],
    }),
  );
  d1('migrations', 'apply');
  d1(
    'execute',
    '--command',
    `
    INSERT INTO accepted_forms VALUES ('${receipt}','${yesterday}'), ('${quote}','${today}'),
      ('${overdue}','${shiftDay(today, -35)}'), ('${closed}','${yesterday}');
    INSERT INTO enquiries(reference,received,designs,status,follow_up) VALUES
      ('${quote}','${today}','[]','new',NULL),
      ('${overdue}','${shiftDay(today, -35)}','[]','contacted','${yesterday}'),
      ('${closed}','${yesterday}','[]','closed','${yesterday}');
    INSERT INTO studio_quotes(reference,version,issued,expires,follow_up,items,discount,total)
      VALUES ('${quote}',1,'${today}','${shiftDay(today, 14)}','${today}',
        '[{"description":"Panel","quantity":1,"unit":25000}]',0,25000);
    INSERT INTO conversion_counts(day,event,path,count) VALUES('${today}','whatsapp','/contact',3);
  `,
  );
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwt = await new SignJWT({ email: 'observer@example.test', type: 'app' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer('https://shop-test.cloudflareaccess.com')
    .setAudience('studio-local')
    .setSubject('fixture')
    .setExpirationTime('1h')
    .sign(privateKey);
  const socket = createServer();
  await new Promise((done) => socket.listen(0, '127.0.0.1', done));
  const port = socket.address().port;
  await new Promise((done) => socket.close(done));
  const base = 'http://127.0.0.1:' + port;
  server = spawn(
    process.execPath,
    [
      cli,
      'dev',
      '--config',
      'wrangler.json',
      '--local',
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--var',
      'SHOP_ACCESS_TEAM:shop-test',
      '--var',
      'SHOP_ACCESS_AUD:studio-local',
      '--var',
      'SHOP_TEST_PUBLIC_KEY:' + Buffer.from(await exportSPKI(publicKey)).toString('base64'),
    ],
    { ...options, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const admin = base + '/admin/';
  for (let n = 0; n < 90; n++) {
    assert.equal(server.exitCode, null, 'Local Worker exited');
    if ((await fetch(admin).catch(() => null))?.status === 403) break;
    await delay(500);
  }
  assert.equal((await fetch(admin)).status, 403);
  const files = globSync('.wrangler/state/v3/d1/**/*.sqlite', { cwd: root }).filter(
    (f) => !f.endsWith('metadata.sqlite'),
  );
  assert.equal(files.length, 1);
  database = new DatabaseSync(join(root, files[0]), { readOnly: true });
  browser = await chromium.launch({ headless: !observe });
  const context = await browser.newContext({
    viewport: observe ? null : { width: 1440, height: 950 },
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(10000);
  let conflicts = 0;
  context.on('response', (res) => {
    if (res.url() === admin + 'crm-api' && res.status() === 409) conflicts++;
  });
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/api/mail') evidence.mailAttempts++;
    if (url.origin !== base || url.pathname.startsWith('/api/')) return route.abort();
    return route.continue({ headers: { ...request.headers(), 'cf-access-jwt-assertion': jwt } });
  });
  const page = await context.newPage();
  const open = async (url) => assert.equal((await page.goto(url)).status(), 200);
  await open(admin);
  if (observe) console.log('Dashboard ready. Use the browser window showing the local studio dashboard.');
  const report = page.locator('#enquiry-reconciliation');
  const measure = (label) => report.locator('tbody tr').filter({ hasText: label }).locator('td').first().textContent();
  assert.equal(Number(await measure('Receipts missing a form lead')), 1);
  await task(
    'recovery',
    `Synthetic inbox receipt ${receipt} from ${yesterday} has no lead. Reconcile it once without sending anything.`,
    async () => {
      await page.locator('#operations .history').waitFor({ state: 'attached' });
      await page.locator('nav a[href="#enquiry-reconciliation"]').press('Enter');
      await page.waitForFunction(
        () => document.activeElement === document.querySelector('#enquiry-reconciliation summary'),
      );
      await report.getByRole('link', { name: 'Check accepted forms' }).press('Enter');
      await page.waitForURL(admin + '#accepted-forms');
      await page.waitForFunction(() => document.activeElement?.id === 'accepted-forms');
      await page.getByLabel('Inbox reference').fill(receipt);
      await page.getByLabel('Inbox reference').press('Enter');
      await page.waitForURL(admin + '?inbox=' + receipt + '#accepted-forms');
      page.once('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Recover form ' + receipt }).click();
      await page.waitForURL(admin + '?reference=' + receipt + '#leads');
    },
    () =>
      database
        .prepare("SELECT count(*) n FROM enquiries WHERE source='form' AND reference=? AND received=?")
        .get(receipt, yesterday).n === 1 && evidence.mailAttempts === 0,
  );

  const url = admin + 'quote/?reference=' + quote;
  if (!observe) {
    const retry = await page.evaluate(
      async (reference) =>
        (
          await fetch('/admin/api?lead', {
            method: 'POST',
            headers: { 'x-shop-admin': '1', 'content-type': 'application/json' },
            body: JSON.stringify({ reference, recover: true }),
          })
        ).status,
      receipt,
    );
    assert.equal(retry, 409);
    await page.setViewportSize({ width: 390, height: 844 });
    await open(admin + '?status=contacted&receipts=2#accepted-forms');
    const inbox = page.getByLabel('Inbox reference');
    const panel = page.locator('#accepted-forms');
    await inbox.fill(quote.toUpperCase());
    await page.getByRole('button', { name: 'Find receipt' }).click();
    await panel.getByText('View existing enquiry').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('status'), 'contacted');
    assert(!new URL(page.url()).searchParams.has('receipts'));
    assert.equal(await panel.locator('[data-recover]').count(), 0);
    assert(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await inbox.fill(crypto.randomUUID());
    await inbox.press('Enter');
    await panel.getByText(/No acceptance receipt found/).waitFor();
    assert.equal(await panel.locator('[data-recover]').count(), 0);
    await panel.getByText('Show all unmatched receipts').click();
    await panel.getByText('No unmatched receipts.').waitFor();
    await panel.getByText('Back to reconciliation').press('Enter');
    await page.waitForFunction(
      () => document.activeElement === document.querySelector('#enquiry-reconciliation summary'),
    );
    await page.setViewportSize({ width: 1440, height: 950 });
  }
  await open(url);
  const colleague = await context.newPage();
  await colleague.goto(url);
  await colleague.locator('[name=quantity]').fill('2');
  await colleague.locator('[type=submit]').click();
  await colleague.locator('h1').filter({ hasText: 'Rev 2' }).waitFor();
  await colleague.close();
  await page.bringToFront();
  await task(
    'quotation',
    'Change the item description to Oak panel and save. A colleague has changed quantity to two. Keep both changes in the latest revision.',
    async () => {
      await page.locator('[name=description]').fill('Oak panel');
      await page.locator('[type=submit]').click();
      await page.locator('#latest').waitFor();
      assert.equal(await page.locator('[name=description]').inputValue(), 'Oak panel');
      const popup = page.waitForEvent('popup');
      await page.locator('#latest').click();
      const latest = await popup;
      assert.equal(await latest.locator('[name=quantity]').inputValue(), '2');
      await latest.locator('[name=description]').fill('Oak panel');
      await latest.locator('[type=submit]').click();
      await latest.locator('h1').filter({ hasText: 'Rev 3' }).waitFor();
      assert.match(await latest.locator('strong').innerText(), /500\.00/);
    },
    () =>
      conflicts > 0 &&
      database
        .prepare(
          "SELECT count(*) n FROM studio_quotes WHERE version=3 AND total=50000 AND json_extract(items,'$[0].description')='Oak panel' AND json_extract(items,'$[0].quantity')=2",
        )
        .get().n === 1,
  );
  for (const tab of context.pages()) await tab.close();
  const desk = await context.newPage();
  await desk.goto(admin);
  await task(
    'whatsapp',
    `Record one new synthetic WhatsApp conversation for AED 1,250.50. No design was selected. Follow up on ${tomorrow}. Do not send a message.`,
    async () => {
      await desk.locator('nav a[href="#leads"]').click();
      const form = desk.locator('#new-chat-lead');
      await form.locator('[name=value]').fill('1250.50');
      await form.locator('[name=date]').fill(tomorrow);
      await form.locator('button').click();
      await desk.waitForURL(/reference=.*#leads/);
      assert.match(await desk.locator('#leads summary').innerText(), /WhatsApp/);
    },
    () => {
      const rows = database.prepare("SELECT * FROM enquiries WHERE source='whatsapp'").all();
      return (
        rows.length === 1 && rows[0].value_fils === 125050 && rows[0].follow_up === tomorrow && rows[0].designs === '[]'
      );
    },
  );
  await desk.goto(admin);
  await task(
    'overdue',
    'Show only open enquiries overdue for follow-up. Leave the filtered list on screen.',
    async () => {
      await desk.locator('nav a[href="#enquiry-reconciliation"]').click();
      await desk.getByText('Overdue follow-ups', { exact: true }).click();
      await desk.waitForURL('**/?follow=overdue#lead-filters');
    },
    async () => {
      const listed = desk.locator('#leads summary');
      return (
        new URL(desk.url()).searchParams.get('follow') === 'overdue' &&
        (await listed.count()) === 1 &&
        (await listed.innerText()).includes(overdue)
      );
    },
  );
  assert.equal(dubaiDay(), today, 'Dubai date changed during rehearsal. Restart with fresh dates.');
  assert.equal(evidence.mailAttempts, 0);
  await desk.goto(admin);
  const before = await desk
    .locator('#sales table')
    .evaluateAll((tables) =>
      tables
        .filter((t) => /^(Sales activity|Enquiry checks)/.test(t.caption?.textContent ?? ''))
        .flatMap((t) =>
          [...t.tBodies[0].rows].map((r) => [
            r.cells[0].textContent.trim(),
            Number(r.cells[1].textContent),
            Number(r.cells[2].textContent),
          ]),
        ),
    );
  assert.equal(before.length, 15);
  await browser.close();
  const snapshot = join(root, 'snapshot.sql');
  d1('export', '--output', snapshot);
  const restored = restoreDatabase(readFileSync(snapshot, 'utf8'));
  try {
    for (const table of [
      'enquiries',
      'accepted_forms',
      'design_demand',
      'studio_quotes',
      'lead_history',
      'conversion_counts',
    ]) {
      const query = 'SELECT * FROM ' + table + ' ORDER BY rowid';
      assert.deepEqual(restored.prepare(query).all(), database.prepare(query).all(), table);
    }
    // Run the dashboard's own report queries against the reloaded SQLite export.
    const report = await salesReport(
      {
        prepare: (sql) => ({ bind: (day) => () => ({ results: restored.prepare(sql).all({ '?1': day }) }) }),
        batch: (queries) => queries.map((query) => query()),
      },
      today,
    );
    const after = [...report.summary, ...report.reconciliation].map(({ label, current, previous }) => [
      label,
      current,
      previous,
    ]);
    assert.deepEqual(after.sort(), before.sort());
    const metrics = new Map(after.map(([name, current, previous]) => [name, [current, previous]]));
    if (evidence.tasks.every((task) => task.completed)) {
      assert.deepEqual(metrics.get('Acceptance receipts'), [3, 1]);
      assert.deepEqual(metrics.get('Form enquiries'), [3, 1]);
      assert.deepEqual(metrics.get('Receipts missing a form lead'), [0, 0]);
      assert.deepEqual(metrics.get('WhatsApp leads logged by staff'), [1, 0]);
      assert.deepEqual(metrics.get('Site-wide WhatsApp clicks'), [3, 0]);
      assert.deepEqual(
        restored
          .prepare('SELECT version,total FROM studio_quotes ORDER BY version')
          .all()
          .map((r) => [r.version, r.total]),
        [
          [1, 25000],
          [2, 50000],
          [3, 50000],
        ],
      );
    }
    evidence.restored = true;
    evidence.conflicts = conflicts;
    evidence.metrics = Object.fromEntries(metrics);
    if (observe && evidence.tasks.every((task) => task.completed && task.help === 'none'))
      evidence.staffAcceptance = 'unaided';
    console.log('Restored synthetic data and reconciled both periods for all 15 measures.');
    if (observe) console.log('Session finished. Staff result:', evidence.staffAcceptance);
  } finally {
    restored.close();
  }
} finally {
  save();
  console.log('Rehearsal evidence', output);
  terminal?.close();
  await browser?.close();
  database?.close();
  if (server && server.exitCode === null) {
    server.kill();
    await Promise.race([new Promise((done) => server.once('exit', done)), delay(2000)]);
  }
  assert.equal(dirname(root), resolve('.astro'));
  rmSync(root, { recursive: true, force: true, maxRetries: 5 });
}
