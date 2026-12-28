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
  TURNSTILE_SECRET_KEY: 'test-only',
};
const valid = {
  fullname: 'A Visitor',
  phone: '+971500000000',
  email: 'visitor@example.test',
  message: 'Please discuss a living room project.',
  'cf-turnstile-response': 'test-token',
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
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  return Response.json({ success: true, hostname: 'example.test' });
};
const reset = () => {
  calls = [];
};
assert.equal((await handleForm(request(), env, mock)).status, 200);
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
  assert.equal((await handleForm(request({ ...valid, project }), env, mock)).status, 200);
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
  assert.equal((await handleForm(request({ ...valid, ...invalid }), env, mock)).status, 400);
}
assert.equal(calls.length, 0);
assert.equal(
  (await handleForm(request({ ...valid, area: 'Marina', reply: 'Phone', dimensions: '5 × 3 m' }), env, mock)).status,
  200,
);
assert.match(calls[1][1].text, /Installation area: Marina/);
reset();
const save = async (...args) => accepted.push(args);
const consult = { ...valid, appointment: '2099-01-01T10:30' };
for (const [designs, quantities] of [
  ['1,design-abc,wrong!', '1,2,3'],
  ['1,1', '1,2'],
  ['1', ''],
  ['1,2', '1'],
  ['1', '0'],
  ['1', '101'],
  ['1', '2.5'],
  ['', '1'],
  ['1', ['2']],
  ['1', '01'],
])
  assert.equal((await handleForm(request({ ...valid, designs, quantities }), env, mock, save)).status, 400);
for (const appointment of ['2000-01-01T13:00', '2099-02-30T12:00', 'bad'])
  assert.equal((await handleForm(request({ ...consult, appointment }), env, mock, save)).status, 400);
for (const send of [
  async () => {
    throw new Error('private provider detail');
  },
  async () => undefined,
  async () => ({ messageId: ' ' }),
]) {
  const response = await handleForm(request(consult), { ...env, CONTACT_MAIL: { send } }, mock, save);
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await response.text(), /private provider detail/);
}
assert.equal(accepted.length, 0);
reset();
assert.equal((await handleForm(request(consult), env, mock, save)).status, 200);
assert.deepEqual(accepted, [[accepted[0][0], [], consult.appointment, null]]);
assert(calls[1][1].text.includes(consult.appointment));
assert(calls[1][1].text.startsWith('Enquiry: ' + accepted[0][0] + '\n'));
reset();
const cases = [
  [{ ...valid, email: 'invalid' }, env, 400],
  [{ ...valid, fullname: {} }, env, 400],
  [{ ...valid, phone: '' }, env, 400],
  [{ ...valid, message: 'x'.repeat(5001) }, env, 400],
  [{ ...valid, 'cf-turnstile-response': '' }, env, 400],
  [valid, { ...env, CONTACT_MAIL: undefined }, 503],
  [valid, { ...env, CONTACT_SENDER_EMAIL: undefined }, 503],
  [valid, { ...env, CONTACT_EMAIL: 'wrong@example.test' }, 503],
  [valid, {}, 503],
  [{ ...valid, company_name: 'spam' }, env, 200],
  ['{', env, 400],
  [null, env, 400],
  ['x'.repeat(20001), env, 413],
];
for (const [body, config, status] of cases) {
  reset();
  assert.equal((await handleForm(request(body), config, mock)).status, status);
  assert.equal(calls.length, 0);
}
reset();
assert.equal(
  (await handleForm(request(valid, { headers: { Origin: 'https://elsewhere.test' } }), env, mock)).status,
  403,
);
assert.equal(calls.length, 0);
assert.equal((await handleForm(request(), env, async () => new Response('{"success":false}'))).status, 400);
for (const hostname of [undefined, 'elsewhere.test']) {
  let calls = 0;
  const response = await handleForm(request(), env, async () => {
    calls++;
    return new Response(JSON.stringify({ success: true, hostname }));
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 1);
}
assert.equal(
  (
    await handleForm(request(), env, async () => {
      throw new Error('timeout');
    })
  ).status,
  502,
);
const form = new Request('https://example.test/api/mail', { method: 'POST', body: new URLSearchParams(valid) });
assert.equal((await handleForm(form, env, mock)).status, 200);
const repeat = { ...valid, reference: crypto.randomUUID(), studio: '/portfolio/sample/' };
reset();
const seen = async (ref) => (accepted.some(([id]) => id === ref) ? 'accepted' : 'reserved');
const before = accepted.length;
assert.equal((await handleForm(request(repeat), env, mock, save, seen)).status, 200);
const duplicate = await handleForm(request(repeat), env, mock, save, seen);
assert.equal(duplicate.status, 409);
assert((await duplicate.text()).includes(repeat.reference));
assert.equal(accepted.length, before + 1);
assert.deepEqual(
  calls.map(([url]) => url === 'binding'),
  [false, true, false],
);
assert(calls[1][1].text.startsWith('Enquiry: ' + repeat.reference + '\n'));
assert.match(calls[1][1].text, /Studio page: \/portfolio\/sample\//);
assert.equal(accepted.at(-1)[3], repeat.studio);
const unavailable = async () => {
  throw new Error('D1 unavailable');
};
assert.equal((await handleForm(request(repeat), env, mock, save, unavailable)).status, 200);
assert.equal(calls.at(-1)[0], 'binding');
await handleForm(request({ ...repeat, studio: '//example.org' }), env, mock, save);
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
let state = 'reserved';
const checkState = async () => state;
const outcome = handleForm(request(repeat), delayed, mock, save, checkState, async (ref) => {
  assert.equal(ref, repeat.reference);
  state = 'uncertain';
});
await started.promise;
assert.equal(accepted.length, count);
const uncertain = await outcome;
assert.equal(uncertain.status, 502);
assert((await uncertain.text()).includes(repeat.reference));
pending.resolve({ messageId: 'late' });
await pending.promise;
assert.equal(state, 'uncertain');
const lateRetry = await handleForm(request(repeat), delayed, mock, save, checkState);
assert.equal(lateRetry.status, 409);
assert.match(await lateRetry.text(), /couldn't confirm delivery/);
assert.equal(sends, 1);
assert.equal(accepted.length, count);
assert.equal(
  (
    await handleForm(request(repeat), env, mock, async () => {
      throw new Error('dashboard unavailable');
    })
  ).status,
  200,
);
console.log(
  'Form tests passed: contact, malformed input, limits, origin, honeypot, config, Turnstile and provider failures. All outbound requests mocked.',
);
