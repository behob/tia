import assert from 'node:assert/strict';
import { handleForm } from '../src/lib/formHandlers.ts';
const env = {
  CONTACT_EMAIL: 'studio@example.test',
  SENDER_EMAIL: 'sender@example.test',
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
assert.equal((await handleForm(request(), env, 'contact', mock)).status, 200);
assert.equal(calls.length, 2);
assert.equal(JSON.parse(calls[1][1].body).reply_to, valid.email);
assert.equal(JSON.parse(calls[1][1].body).to[0], env.CONTACT_EMAIL);
reset();
for (const project of ['', 'Villa', 'a'.repeat(80)]) {
  assert.equal((await handleForm(request({ ...valid, project }), env, 'contact', mock)).status, 200);
  const { text } = JSON.parse(calls[1][1].body);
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
assert.match(JSON.parse(calls[1][1].body).text, /Installation area: Marina/);
reset();
const save = async (...args) => accepted.push(args);
const consult = { ...valid, appointment: '2099-01-01T10:30', designs: '1,design-abc,wrong!' };
for (const appointment of ['2000-01-01T13:00', '2099-02-30T12:00', 'bad'])
  assert.equal((await handleForm(request({ ...consult, appointment }), env, 'contact', mock, save)).status, 400);
assert.equal(
  (
    await handleForm(
      request(consult),
      env,
      'contact',
      async (url, options) => (url.includes('siteverify') ? mock(url, options) : new Response(null, { status: 503 })),
      save,
    )
  ).status,
  502,
);
assert.equal(accepted.length, 0);
reset();
assert.equal((await handleForm(request(consult), env, 'contact', mock, save)).status, 200);
assert.deepEqual(accepted, [[accepted[0][0], ['1', 'design-abc'], consult.appointment, null]]);
assert(JSON.parse(calls[1][1].body).text.includes(consult.appointment));
assert.equal(calls[1][1].headers['Idempotency-Key'], 'enquiry/' + accepted[0][0]);
reset();
assert.equal((await handleForm(request(), env, 'newsletter', mock)).status, 200);
assert.equal(calls[1][0], 'https://api.resend.com/contacts');
assert.equal(JSON.parse(calls[1][1].body).unsubscribed, false);
const cases = [
  [{ ...valid, email: 'invalid' }, env, 'contact', 400],
  [{ ...valid, fullname: {} }, env, 'contact', 400],
  [{ ...valid, phone: '' }, env, 'contact', 400],
  [{ ...valid, message: 'x'.repeat(5001) }, env, 'contact', 400],
  [{ ...valid, 'cf-turnstile-response': '' }, env, 'contact', 400],
  [{ ...valid, consent: '' }, env, 'newsletter', 400],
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
    await handleForm(request(), env, 'contact', async () =>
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
console.log(
  'Form tests passed: contact, newsletter, malformed input, limits, origin, honeypot, consent, config, Turnstile and provider failures. All outbound requests mocked.',
);

const repeat = { ...valid, reference: crypto.randomUUID(), studio: '/portfolio/sample/' };
reset();
for (let i = 0; i < 2; i++) assert.equal((await handleForm(request(repeat), env, 'contact', mock, save)).status, 200);
assert.equal(calls[1][1].headers['Idempotency-Key'], calls[3][1].headers['Idempotency-Key']);
assert.match(JSON.parse(calls[1][1].body).text, /Studio page: \/portfolio\/sample\//);
assert.equal(accepted.at(-1)[3], repeat.studio);
await handleForm(request({ ...repeat, studio: '//example.org' }), env, 'contact', mock, save);
assert.equal(accepted.at(-1)[3], null);
