import assert from 'node:assert/strict';

import { localD1 } from '../local-d1.mjs';
import { handleForm } from '../../src/lib/formHandlers.ts';
import { reserveForm } from '../../src/lib/formReservations.ts';
import { captureEnquiry } from '../../src/lib/shop/requested-lines.ts';

// Use the exact serialized browser requests with mocked provider boundaries.
async function verifyAccepted(attempts, products) {
  let dispose;
  try {
    const db = await localD1({ after: (fn) => (dispose = fn) });
    const body = attempts.at(-1);
    const ids = body.get('designs').split(',');
    const counts = body.get('quantities').split(',').map(Number);
    const expected = [];
    await db.prepare("INSERT INTO shop_categories(name,position) VALUES('Test',0)").run();
    for (const [i, id] of ids.entries()) {
      const { price } = products.find((product) => product.id === id);
      expected.push({ id, quantity: counts[i], unitFils: price == null ? null : Math.round(price * 100) });
      await db
        .prepare("INSERT INTO shop_products(id,category,position,details) VALUES(?,'Test',?,?)")
        .bind(id, i, JSON.stringify({ id, name: id, price, status: 'published' }))
        .run();
    }
    const emails = [];
    const submit = (data, unavailable = false) =>
      handleForm(
        new Request('https://example.test/api/mail', { method: 'POST', body: data }),
        {
          SHOP_DB: db,
          CONTACT_EMAIL: 'info@tiadecors.com',
          CONTACT_SENDER_EMAIL: 'sender@example.test',
          TURNSTILE_SECRET_KEY: 'test-only',
          CONTACT_MAIL: unavailable
            ? undefined
            : {
                send: async ({ text }) => {
                  emails.push(text);
                  return { messageId: 'mock' };
                },
              },
        },
        async () => Response.json({ success: true, hostname: 'example.test' }),
        (...args) => captureEnquiry(db, ...args),
        (ref) => reserveForm(db, ref),
      );
    if (attempts.length === 2) {
      assert.equal((await submit(attempts[0], true)).status, 503);
      assert.equal((await db.prepare('SELECT count(*) AS n FROM enquiries').first()).n, 0);
    }
    assert.equal((await submit(body)).status, 200);
    assert.equal((await submit(body)).status, 409);
    assert.equal(emails.length, 1);
    const { results } = await db.prepare('SELECT reference,requested_lines FROM enquiries').all();
    assert.equal(results.length, 1);
    assert(results[0].reference === body.get('reference'));
    assert.deepEqual(JSON.parse(results[0].requested_lines), expected);
    assert(emails[0].includes(body.get('message')));
    if (body.get('area')) assert(emails[0].includes('Installation area: ' + body.get('area')));
    for (const line of expected) assert(emails[0].includes('TIA-' + line.id + ' × ' + line.quantity + ' · '));
  } finally {
    await dispose?.();
  }
}

export async function checkEnquiryLines(browser, base, products) {
  for (const width of [320, 390, 1440]) {
    const blocked = width === 320;
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width, height: 844 },
    });
    page.setDefaultTimeout(8000);
    await page.context().route('https://wa.me/**', (route) => route.abort());
    await page.addInitScript((blocked) => {
      window.turnstile = {
        render(_, opts) {
          this.callback = opts.callback;
          this.callback('mock');
          return 'mock';
        },
        reset() {
          this.callback('mock');
        },
      };
      if (blocked)
        Object.defineProperty(window, 'sessionStorage', {
          get() {
            throw new Error('Storage disabled');
          },
        });
    }, blocked);
    const sent = [];
    // Synthetic submissions must not displace the conversion report's top ten fixtures.
    await page.route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
    await page.route('**/api/mail', (route) => {
      sent.push(new URLSearchParams(route.request().postData()));
      return route.fulfill({ status: sent.length === 1 ? 503 : 200, body: 'Test only' });
    });
    const category = base + '/shop/category/bathroom/';
    await page.goto(category);
    const quick = page.locator('.collection-grid [data-quick]');
    const selection = page.locator('#quote [data-lines] select').first();
    const area = page.locator('#quote [name=area]');
    const appointment = page.locator('#quote-appointment');
    const message = page.locator('#quote-message');
    const escape = () => page.keyboard.press('Escape');
    const brief = page.locator('#quote [data-brief] summary');
    const consult = page.locator('#quote .consultation summary');
    const chat = page.locator('#quote [data-chat]');
    const time = '2099-05-01T10:00';
    const cards = page.locator('.collection-grid [data-chat=card]');
    const guide = page.locator('#chat-guide');
    const choice = page.locator('#chat-choice');
    const preview = page.locator('#chat-preview');
    const dimensions = guide.locator('[name=dimensions]');
    await cards.first().press('Enter');
    await guide.locator('select').selectOption('Discuss installation');
    await guide.locator('summary').click();
    await dimensions.fill('4 x 5 m');
    assert(await page.locator('#chat-transfer').isHidden());
    const original = await preview.innerText();
    assert(original.includes('4 x 5 m'));
    assert.equal(new URL(await guide.locator('a').getAttribute('href')).searchParams.get('text'), original);
    await escape();
    assert(await cards.first().evaluate((el) => el === document.activeElement));
    if (!blocked) await page.reload();
    await cards.first().click();
    assert.equal(await preview.innerText(), original);
    assert.equal(await guide.locator('select').inputValue(), 'Discuss installation');
    await escape();
    await cards.nth(1).press('Enter');
    assert(await choice.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await choice.locator('[data-cancel]').press('Enter');
    assert(await cards.nth(1).evaluate((el) => el === document.activeElement));
    await cards.nth(1).click();
    await choice.locator('[data-resume]').click();
    assert.equal(await preview.innerText(), original);
    await escape();
    await cards.nth(1).click();
    await choice.locator('[data-replace]').click();
    assert.equal(await dimensions.inputValue(), '');
    assert.equal(await guide.locator('select').inputValue(), 'Request a quotation');
    assert(!(await preview.innerText()).includes('4 x 5 m'));
    await guide.locator('footer button').click();
    assert(await page.locator('#resume-chat').isHidden());
    await quick.first().click();
    await brief.click();
    await area.fill('Area A');
    await brief.click();
    await consult.click();
    await appointment.fill(time);
    await consult.click();
    assert.match(await brief.innerText(), /Area A/);
    assert.match(await consult.innerText(), /2099-05-01/);
    await escape();
    await quick.nth(1).click();
    assert.equal(await area.inputValue(), '');
    assert.equal(await appointment.inputValue(), '');
    await chat.click();
    assert(!(await page.locator('#chat-preview').innerText()).includes('Area A'));
    await escape();
    await escape();
    await quick.first().click();
    assert.equal(await area.inputValue(), 'Area A');
    assert.equal(await appointment.inputValue(), time);
    await message.fill('Only my notes');
    await selection.selectOption('3');
    assert.equal(await message.inputValue(), '');
    assert.equal(await area.inputValue(), '');
    assert.equal(await appointment.inputValue(), '');
    await page.locator('#quote [data-estimate]').filter({ hasText: '20,850' }).waitFor();
    await selection.selectOption('1');
    assert.equal(await message.inputValue(), 'Only my notes');
    assert.equal(await area.inputValue(), 'Area A');
    assert.equal(await appointment.inputValue(), time);
    await chat.click();
    assert(await page.locator('#chat-transfer').isVisible());
    assert.match(await preview.innerText(), /Area A/);
    assert.doesNotMatch(await preview.innerText(), /Only my notes|2099-05/);
    await guide.locator('footer button').click();
    await page.locator('#quote [data-clear-time]').click();
    assert.equal(await appointment.inputValue(), '');
    await appointment.fill(time);
    if (!blocked) {
      assert(!(await page.evaluate(() => /2099-05|Only my notes/.test(JSON.stringify(sessionStorage)))));
      await page.reload();
      await quick.nth(1).click();
      assert.equal(await area.inputValue(), '');
      await escape();
      await quick.first().click();
      assert.equal(await area.inputValue(), 'Area A');
      assert.equal(await appointment.inputValue(), '');
    }
    for (const [name, value] of [
      ['fullname', 'Test visitor'],
      ['email', 'visitor@example.test'],
      ['phone', '0000000000'],
    ])
      await page.locator('#quote [name=' + name + ']').fill(value);
    await message.fill('Confirm lead times');
    const submit = page.locator('#quote [type=submit]');
    await submit.click();
    await page.locator('#quote .form-feedback.error').waitFor();
    assert.equal(await area.inputValue(), 'Area A');
    await submit.click();
    await page.locator('#quote .form-feedback.success').waitFor();
    assert.equal(sent[0].get('reference'), sent[1].get('reference'));
    assert.equal(sent[1].get('quantities'), '1');
    await verifyAccepted(sent, products);
    assert.equal(sent[1].get('message'), 'Confirm lead times');
    await escape();
    await quick.first().click();
    assert.equal(await area.inputValue(), '');
    assert.equal(await appointment.inputValue(), '');
    await escape();
    await page.locator('.collection-grid .title a').first().click();
    const qty = page.locator('#item-enquiry [name=quantity]');
    await qty.fill('3');
    await page.locator('.board-tools [data-save]').click();
    await page.locator('.shop-item [data-save]').first().click();
    await page.locator('#open-board').click();
    await page.locator('#board-items select').first().waitFor();
    assert.deepEqual(await page.locator('#board-items select').evaluateAll((els) => els.map((el) => el.value)), [
      '3',
      '1',
    ]);
    await page.locator('#board-quote').click();
    await brief.click();
    await area.fill('Personal board');
    await escape();
    const link = await page.locator('#board-url').inputValue();
    const refs = new URLSearchParams(new URL(link).hash.slice(1)).get('board');
    await page.locator('#board-contact').click();
    const contact = page.locator('#enquiry');
    await contact.locator('[data-lines] select').first().waitFor();
    assert.equal(await contact.locator('[name=area]').inputValue(), '');
    assert.equal(await contact.locator('[name=quantities]').inputValue(), '3,1');
    await page.locator('#enquiry-message').fill('Keep these notes');
    await contact.locator('[data-lines] select').last().selectOption('4');
    assert.equal(await contact.locator('[name=quantities]').inputValue(), '3,4');
    assert.equal(await page.locator('#enquiry-message').inputValue(), '');
    await page.locator('#contact-chat[href]').waitFor();
    assert.match(new URL(await page.locator('#contact-chat').getAttribute('href')).searchParams.get('text'), /× 4/);
    // An absent line must be removed explicitly. Keep the verified quantities and current brief.
    await page.goto(base + '/contact/?designs=' + refs + ',absent-example&qty=3,4,2&source=personal');
    await contact.locator('[data-remove]').waitFor();
    await contact.locator('[data-brief] summary').click();
    await contact.locator('[name=area]').fill('Repair district');
    await page.locator('#enquiry-message').fill('Keep these notes');
    await contact.locator('[data-remove]').click();
    await contact.locator('[data-send]:enabled').waitFor();
    assert.equal(await contact.locator('[name=area]').inputValue(), 'Repair district');
    await contact.locator('[name=fullname]').fill('Test visitor');
    await contact.locator('[name=phone]').fill('0000000000');
    await contact.locator('[name=email]').fill('visitor@example.test');
    await contact.locator('[type=submit]').click();
    await contact.locator('.form-feedback.success').waitFor();
    assert.equal(sent.at(-1).get('area'), 'Repair district');
    assert.equal(sent.at(-1).get('designs'), refs);
    assert.equal(sent.at(-1).get('quantities'), '3,4');
    await verifyAccepted(sent.slice(-1), products);
    assert.equal(sent.at(-1).get('message'), 'Keep these notes');
    assert.equal(await contact.locator('[name=quantities]').inputValue(), '');
    assert.equal(await contact.locator('[name=designs]').inputValue(), '');
    await page.goto(link);
    await page.locator('#board-quote').click();
    assert.equal(await area.inputValue(), '');
    await page.goto(base + '/contact/?designs=' + refs);
    assert.equal(await contact.locator('[name=quantities]').inputValue(), '1,1');
    await page.close();
  }
  console.log('Quote details, appointment isolation, saved quantities, retry and older links passed.');
}
