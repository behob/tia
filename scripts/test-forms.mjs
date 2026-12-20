import assert from 'node:assert/strict';
import { handleForm } from '../src/lib/formHandlers.ts';
const env = {
  CONTACT_EMAIL: 'info@tiadecors.com',
  CONTACT_SENDER_EMAIL: 'sender@example.test',
  CONTACT_MAIL: {
    async send(message) {
      calls.push(['binding', message]);
      return { messageId: 'mock-id' };
    },
  },
  RESEND_API_KEY: 'test-only',
  TURNSTILE_SECRET_KEY: 'test-only',
  NEWSLETTER_ENABLED: 'true',
};
const valid = {
  fullname: 'A Visitor',
  phone: '+971500000000',
  email: 'visitor@example.test',
  message: 'Please discuss a living room project.',
  'cf-turnstile-response': 'test-token',
  consent: 'yes',
};
const request = (body = valid, options = {}) =>
  new Request('https://example.test/api/mail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://example.test', ...options.headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
let calls = [];
const accepted = [];
const mock = async (url, options) => {
  calls.push([url, options]);
  return new Response(
    JSON.stringify(url.includes('siteverify') ? { success: true, hostname: 'example.test' } : { id: 'mock-id' }),
  );
};
const reset = () => {
  calls = [];
};
assert.equal((await handleForm(request(), { ...env, RESEND_API_KEY: undefined }, 'contact', mock)).status, 200);
assert.deepEqual(
  calls.map(([url]) => url),
  ['https://challenges.cloudflare.com/turnstile/v0/siteverify', 'binding'],
);
assert.deepEqual(calls[1][1].from, { name: 'TIA Interior', email: env.CONTACT_SENDER_EMAIL });
assert.equal(calls[1][1].subject, 'Website enquiry from A Visitor');
assert.equal(calls[1][1].replyTo, valid.email);
assert.equal(calls[1][1].to, env.CONTACT_EMAIL);
reset();
for (const project of ['', 'Villa', 'a'.repeat(80)]) {
  assert.equal((await handleForm(request({ ...valid, project }), env, 'contact', mock)).status, 200);
  const { text } = calls[1][1];
  if (project) assert(text.includes('Project type: ' + project));
  else assert(!text.includes('Project type:'));
  reset();
}
for (const invalid of [
  { project: 'a'.repeat(81) },
  { project: 'Villa\nOffice' },
  { project: 'Villa\rOffice' },
  { area: 'a'.repeat(81) },
  { reply: 'invalid' },
  { timeline: 'first\nsecond' },
]) {
  assert.equal((await handleForm(request({ ...valid, ...invalid }), env, 'contact', mock)).status, 400);
}
assert.equal(calls.length, 0);
assert.equal(
  (await handleForm(request({ ...valid, area: 'Marina', reply: 'Phone', dimensions: '5 × 3 m' }), env, 'contact', mock))
    .status,
  200,
);
assert.match(calls[1][1].text, /Installation area: Marina/);
reset();
const save = async (...args) => accepted.push(args);
const consult = { ...valid, appointment: '2099-01-01T10:30', designs: '1,design-abc,wrong!' };
for (const appointment of ['2000-01-01T13:00', '2099-02-30T12:00', 'bad'])
  assert.equal((await handleForm(request({ ...consult, appointment }), env, 'contact', mock, save)).status, 400);
for (const send of [
  async () => {
    throw new Error('private provider detail');
  },
  async () => undefined,
  async () => ({ messageId: ' ' }),
]) {
  const response = await handleForm(request(consult), { ...env, CONTACT_MAIL: { send } }, 'contact', mock, save);
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await response.text(), /private provider detail/);
}
assert.equal(accepted.length, 0);
reset();
assert.equal((await handleForm(request(consult), env, 'contact', mock, save)).status, 200);
assert.deepEqual(accepted, [[accepted[0][0], ['1', 'design-abc'], consult.appointment, null]]);
assert(calls[1][1].text.includes(consult.appointment));
assert(calls[1][1].text.startsWith('Enquiry: ' + accepted[0][0] + '\n'));
reset();
assert.equal(
  (
    await handleForm(
      request(),
      { RESEND_API_KEY: 'test-only', NEWSLETTER_ENABLED: 'true', TURNSTILE_SECRET_KEY: 'test-only' },
      'newsletter',
      mock,
    )
  ).status,
  200,
);
assert.equal(calls[1][0], 'https://api.resend.com/contacts');
assert.deepEqual(JSON.parse(calls[1][1].body), { email: valid.email, unsubscribed: false });
assert.equal(calls[1][1].headers.Authorization, 'Bearer test-only');
const cases = [
  [{ ...valid, email: 'invalid' }, env, 'contact', 400],
  [{ ...valid, fullname: {} }, env, 'contact', 400],
  [{ ...valid, phone: '' }, env, 'contact', 400],
  [{ ...valid, message: 'x'.repeat(5001) }, env, 'contact', 400],
  [{ ...valid, 'cf-turnstile-response': '' }, env, 'contact', 400],
  [{ ...valid, consent: '' }, env, 'newsletter', 400],
  [valid, { ...env, CONTACT_MAIL: undefined }, 'contact', 503],
  [valid, { ...env, CONTACT_SENDER_EMAIL: undefined, SENDER_EMAIL: 'old@example.test' }, 'contact', 503],
  [valid, { ...env, CONTACT_EMAIL: 'wrong@example.test' }, 'contact', 503],
  [valid, { ...env, RESEND_API_KEY: undefined }, 'newsletter', 503],
  [valid, {}, 'contact', 503],
  [valid, { ...env, NEWSLETTER_ENABLED: 'false' }, 'newsletter', 503],
  [{ ...valid, company_name: 'spam' }, env, 'contact', 200],
  ['{', env, 'contact', 400],
  [null, env, 'contact', 400],
  ['x'.repeat(20001), env, 'contact', 413],
];
for (const [body, config, kind, status] of cases) {
  reset();
  assert.equal((await handleForm(request(body), config, kind, mock)).status, status);
  assert.equal(calls.length, 0);
}
reset();
assert.equal(
  (await handleForm(request(valid, { headers: { Origin: 'https://elsewhere.test' } }), env, 'contact', mock)).status,
  403,
);
assert.equal(calls.length, 0);
assert.equal((await handleForm(request(), env, 'contact', async () => new Response('{"success":false}'))).status, 400);
for (const hostname of [undefined, 'elsewhere.test']) {
  let calls = 0;
  const response = await handleForm(request(), env, 'contact', async () => {
    calls++;
    return new Response(JSON.stringify({ success: true, hostname }));
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 1);
}
let attempt = 0;
assert.equal(
  (
    await handleForm(request(), env, 'newsletter', async () =>
      ++attempt === 1
        ? new Response('{"success":true,"hostname":"example.test"}')
        : new Response('error', { status: 500 }),
    )
  ).status,
  502,
);
assert.equal(
  (
    await handleForm(request(), env, 'contact', async () => {
      throw new Error('timeout');
    })
  ).status,
  502,
);
const form = new Request('https://example.test/api/mail', { method: 'POST', body: new URLSearchParams(valid) });
assert.equal((await handleForm(form, env, 'contact', mock)).status, 200);
const repeat = { ...valid, reference: crypto.randomUUID(), studio: '/portfolio/sample/' };
reset();
for (let i = 0; i < 2; i++) assert.equal((await handleForm(request(repeat), env, 'contact', mock, save)).status, 200);
assert.deepEqual(
  calls.map(([url]) => url === 'binding'),
  [false, true, false, true],
);
assert.equal(calls[1][1].text, calls[3][1].text);
assert(calls[3][1].text.startsWith('Enquiry: ' + repeat.reference + '\n'));
assert.match(calls[1][1].text, /Studio page: \/portfolio\/sample\//);
assert.equal(accepted.at(-1)[3], repeat.studio);
await handleForm(request({ ...repeat, studio: '//example.org' }), env, 'contact', mock, save);
assert.equal(accepted.at(-1)[3], null);

const confirmed = Promise.withResolvers();
const entered = Promise.withResolvers();
const waiting = handleForm(
  request(repeat),
  {
    ...env,
    CONTACT_MAIL: {
      send() {
        entered.resolve();
        return confirmed.promise;
      },
    },
  },
  'contact',
  mock,
  save,
);
await entered.promise;
assert.equal(
  await Promise.race([waiting, new Promise((resolve) => setImmediate(() => resolve('pending')))]),
  'pending',
);
assert.equal(accepted.at(-1)[3], null);
confirmed.resolve({ messageId: 'accepted' });
assert.equal((await waiting).status, 200);
assert.deepEqual(accepted.at(-1), [repeat.reference, [], null, repeat.studio]);

const pending = Promise.withResolvers();
const started = Promise.withResolvers();
let sends = 0;
const delayed = {
  ...env,
  CONTACT_MAIL: {
    send() {
      sends++;
      started.resolve();
      return pending.promise;
    },
  },
};
const count = accepted.length;
const outcome = handleForm(request(repeat), delayed, 'contact', mock, save);
await started.promise;
assert.equal(accepted.length, count);
assert.equal((await outcome).status, 502);
pending.resolve({ messageId: 'late' });
await pending.promise;
assert.equal(sends, 1);
assert.equal(accepted.length, count);
assert.equal(
  (
    await handleForm(request(repeat), env, 'contact', mock, async () => {
      throw new Error('dashboard unavailable');
    })
  ).status,
  200,
);
console.log(
  'Form tests passed: contact, newsletter, malformed input, limits, origin, honeypot, consent, config, Turnstile and provider failures. All outbound requests mocked.',
);
