import { optimize } from 'svgo';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { auditRelease } from './audit-release.mjs';
import { checkStudioRelease } from './studio-release.mjs';

// Exercise SVGO's selector engine after dependency overrides.
const svg = optimize(
  '<svg xmlns="http://www.w3.org/2000/svg"><style>.accent{fill:red}</style><path class="accent" d="M0 0h2v2Z"/></svg>',
).data;
assert.match(svg, /<path[^>]*fill[:=]"?red/);

const environment = {
  PUBLIC_TURNSTILE_SITE_KEY: '0x4AAAA-valid-public-fixture',
  TURNSTILE_SECRET_KEY: 'private-turnstile-fixture-never-publish',
};
assert.equal(auditRelease({ environment }).length, 0);
for (const key of [
  '',
  'your-cloudflare-turnstile-site-key',
  '1x00000000000000000000AA',
  '2x00000000000000000000AB',
  '3x00000000000000000000FF',
]) {
  assert(auditRelease({ environment: { PUBLIC_TURNSTILE_SITE_KEY: key } }).length > 0);
}
const root = mkdtempSync(join(tmpdir(), 'tia-release-check-'));
try {
  assert(auditRelease({ environment, root, built: true }).some((error) => error.includes('Missing dist/client')));
  const client = join(root, 'dist/client');
  mkdirSync(client, { recursive: true });
  const page = join(client, 'index.html');
  const form = (key) => `<form action="/api/mail" data-enhanced-form><div data-turnstile-key="${key}"></div></form>`;
  writeFileSync(page, form(environment.PUBLIC_TURNSTILE_SITE_KEY));
  assert.deepEqual(auditRelease({ environment, root, built: true }), []);
  const ci = { ...environment, WORKERS_CI_COMMIT_SHA: 'a'.repeat(40) };
  const checkRevision = () => auditRelease({ environment: ci, root, built: true });
  assert.match(checkRevision()[0], /revision/);
  writeFileSync(join(client, 'revision.txt'), 'b'.repeat(40));
  assert.match(checkRevision()[0], /revision/);
  writeFileSync(join(client, 'revision.txt'), ci.WORKERS_CI_COMMIT_SHA);
  assert.deepEqual(checkRevision(), []);
  writeFileSync(page, form(environment.PUBLIC_TURNSTILE_SITE_KEY).replace('/api/mail', '/api/obsolete'));
  assert(auditRelease({ environment, root, built: true }).some((error) => error.includes('unexpected form action')));
  writeFileSync(page, form('previous-build-site-key'));
  assert(auditRelease({ environment, root, built: true }).some((error) => error.includes('Rebuild')));
  writeFileSync(page, '<form action="/api/mail" data-enhanced-form></form>');
  assert(auditRelease({ environment, root, built: true }).some((error) => error.includes('missing')));
  writeFileSync(page, '<main>No form</main>');
  assert(auditRelease({ environment, root, built: true }).some((error) => error.includes('No enhanced forms')));
  writeFileSync(page, form(environment.PUBLIC_TURNSTILE_SITE_KEY));
  const secret = environment.TURNSTILE_SECRET_KEY;
  writeFileSync(join(client, 'app.js'), `const accidentallyPublished = '${secret}'`);
  const failures = auditRelease({ environment, root, built: true });
  assert(failures.some((error) => error.includes('TURNSTILE_SECRET_KEY')));
  assert(!failures.join('\n').includes(secret), 'diagnostics must not expose the leaked value');
} finally {
  // Verify the exact generated target before recursively removing the fixture.
  assert(
    isAbsolute(root) && dirname(resolve(root)) === resolve(tmpdir()) && basename(root).startsWith('tia-release-check-'),
  );
  rmSync(root, { recursive: true, force: true });
}
console.log('Release checks passed: missing/test keys, stale builds, missing widgets and public secret leakage.');

const service = '/services/architectural-design/';
const project = '/portfolio/coastal-harmony-home-commercial-2/';
const site = 'https://tiadecors.com';
const fixture =
  (target, overrides = {}) =>
  (path) => {
    if (overrides[path]) return overrides[path];
    if (path.startsWith('/admin/'))
      return target === 'production'
        ? Response.redirect('https://studio.cloudflareaccess.com/login', 302)
        : new Response(null, { status: 403 });
    if (path === '/studio-sitemap.xml')
      return new Response([service, project].map((p) => '<loc>' + site + p + '</loc>').join(''));
    return new Response(
      `<link rel="canonical" href="${site}${path}"><a href="/contact/?topic=Test&amp;studio=${encodeURIComponent(path)}#enquiry">Contact</a>`,
    );
  };
for (const target of ['production', 'staging']) await checkStudioRelease(fixture(target), target);
await checkStudioRelease(
  fixture('production', {
    '/admin/': new Response('<html>Challenge</html>', {
      status: 403,
      headers: { 'cf-mitigated': 'challenge', 'content-type': 'text/html' },
    }),
  }),
  'production',
);
for (const [path, response] of [
  ['/admin/crm/', new Response('public')],
  ['/admin/', new Response(null, { status: 403 })],
  ['/admin/', new Response('not a challenge page', { status: 403, headers: { 'cf-mitigated': 'challenge' } })],
  ['/admin/quote/', new Response(null, { status: 404 })],
  ['/admin/services/', Response.redirect('https://example.org/', 302)],
  ['/studio-sitemap.xml', new Response('<loc>' + site + service + '</loc>')],
  [project, new Response(null, { status: 404 })],
  [service, new Response(`<link rel="canonical" href="${site}${service}">`)],
  [project, new Response(`<link rel="canonical" href="${site}${service}">`)],
]) {
  await assert.rejects(checkStudioRelease(fixture('production', { [path]: response }), 'production'), (error) =>
    error.message.includes(path),
  );
}
console.log('Studio release fixtures passed for both environments and nine failure cases.');

const { runStages } = await import('./outcome-stages.mjs');
const { shopTrace, unavailable } = await import('../src/lib/shop/availability.ts');
const logs = [];
const warn = console.warn;
try {
  console.warn = (entry) => logs.push(JSON.parse(entry));
  for (const [operation, fault] of [
    ['initialize', new Error('D1_ERROR private')],
    ['items', new Error('D1_ERROR timeout private')],
    ['revision', new Error('D1_ERROR free tier daily row write limit private')],
    ['revision', new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit. private")],
    ['items', new SyntaxError('private')],
  ]) {
    const trace = shopTrace('category');
    trace.begin(operation);
    trace.failed(fault);
  }
} finally {
  console.warn = warn;
}
assert.deepEqual(
  logs.map((r) => [r.operation, r.category]),
  [
    ['initialize', 'database'],
    ['items', 'timeout'],
    ['revision', 'daily-write-limit'],
    ['revision', 'daily-read-limit'],
    ['items', 'mapping'],
  ],
);
assert(!JSON.stringify(logs).includes('private'));
let snapshot;
const fault = unavailable();
assert.equal(fault.status, 503);
assert.equal(fault.headers.get('cache-control'), 'no-store');
assert.match(await fault.text(), /href="\/contact\/"/);
assert.equal(
  await runStages(
    async () => {},
    {
      route: async () => assert.equal(fault.status, 200),
      independent: async () => true,
    },
    (stages) => (snapshot = { ...stages }),
  ),
  false,
);
assert.deepEqual(snapshot, {
  initialRevision: 'pass',
  route: 'fail',
  routeRevision: 'pass',
  independent: 'pass',
  finalRevision: 'pass',
});
let revisionChecks = 0;
assert.equal(
  await runStages(
    async () => assert.equal(++revisionChecks, 1),
    {
      route: async () => assert.fail(),
      independent: async () => true,
    },
    (stages) => (snapshot = { ...stages }),
  ),
  false,
);
assert.equal(snapshot.independent, 'skipped');
assert.equal(snapshot.finalRevision, 'fail');

// A rejected cold probe must not fan out to a second, healthy request.
const { ensureInitialized } = await import('../src/lib/shop/availability.ts');
const binding = {};
const pending = Promise.withResolvers();
const first = ensureInitialized(binding, () => pending.promise);
let probes = 0;
const second = ensureInitialized(binding, async () => {
  probes++;
});
pending.reject(new Error('injected D1 failure'));
await assert.rejects(first);
await second;
await ensureInitialized(binding, async () => {
  probes++;
});
assert.equal(probes, 1);
const { toProduct } = await import('../src/lib/shop/rows.ts');
assert.throws(() => toProduct({ details: '{' }), SyntaxError);
assert.equal(toProduct({ category: 'Bathroom', details: '{}' }).category, 'Bathroom');

const { parseSelection } = await import('../src/lib/shop/selection.ts');
for (const key of ['board', 'compare', 'designs']) {
  const parse = (refs, qty) =>
    parseSelection(new URLSearchParams({ [key]: refs, ...(qty === undefined ? {} : { qty }) }), key);
  assert.deepEqual(parse('a,b'), { ids: ['a', 'b'], amounts: [1, 1], issue: '' });
  assert.deepEqual(parse('a,b', '1,100').amounts, [1, 100]);
  for (const counts of ['0,2', '101,2', '1.5,2', ',2', 'abc,2']) {
    const result = parse('a,b', counts);
    assert(result.issue);
    assert.deepEqual(result.ids, ['b']);
    assert.deepEqual(result.amounts, [2]);
  }
  for (const ids of ['a,a,b', 'a,!,b']) {
    const result = parse(ids, '3,7,2');
    assert(result.issue);
    assert.equal(result.amounts[result.ids.indexOf('b')], 2);
    if (ids === 'a,a,b') assert.deepEqual(result.ids, ['b']);
  }
  assert(parse('a,b', '3').issue.includes('TIA-b'));
  assert(parse('a,b', '1,2,3').issue);
  assert(parseSelection(new URLSearchParams(key + '=a&qty=1&qty=2'), key).issue);
  const max = key === 'compare' ? 3 : 12;
  const ids = Array.from({ length: max }, (_, i) => 'a' + i).join(',');
  assert(!parse(ids).issue);
  assert(parse(ids + ',extra').issue);
}
