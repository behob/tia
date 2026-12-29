import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';

const first = 'design-pebble-bathroom-vanity-01001';
const second = 'design-forest-powder-room-02001';
const pair = [first, second];

async function repair(page, base) {
  const el = (s) => page.locator(s);
  await page.goto(base + '/shop/#compare=' + [first, first, second] + '&qty=3,7,2');
  await el('#keep-lines').waitFor();
  assert(await el('#copy-board').isDisabled());
  assert(await el('#board-chat').isHidden());
  assert(await el('#board-contact').isHidden());
  assert(await el('#import-board').isHidden());
  assert(await el('#board-quote').isHidden());
  assert.equal(await el('#board-items select').inputValue(), '2');
  await el('#keep-lines').press('Enter');
  await el('#board-contact').waitFor();
  const repaired = new URL(await el('#board-url').inputValue());
  assert.equal(repaired.origin, base);
  assert.equal(repaired.hash, '#board=' + second + '&qty=2');
  await page.reload();
  await el('#board-items select').waitFor();
  assert.equal(await el('#board-items select').inputValue(), '2');
  await page.goto(base + '/contact/?designs=' + pair + '&qty=3');
  await el('#enquiry [data-remove]').waitFor();
  assert((await el('#enquiry [data-estimate]').innerText()).includes(second));
  assert.equal(await el('#contact-chat').getAttribute('href'), null);
  await el('#enquiry [data-remove]').click();
  await el('#contact-chat[href]').waitFor();
  assert.equal(await el('#enquiry [name=designs]').inputValue(), first);
  assert.equal(await el('#enquiry [name=quantities]').inputValue(), '3');
}

async function importBoard(page, base, mark) {
  const el = (s) => page.locator(s);
  await page.goto(base + '/shop/category/bathroom/');
  for (const id of pair) await el('.collection-grid [data-save="' + id + '"]').click();
  await el('#open-board').click();
  await page.waitForFunction(() => document.querySelector('#saved-total').textContent === '2');
  mark('saved');
  const quantities = el('#board-items select');
  await quantities.first().selectOption('3');
  await quantities.last().selectOption('2');
  // Use the generated share field without changing the user's clipboard.
  const link = await el('#board-url').inputValue();
  assert.equal(link, base + '/shop/#board=' + pair + '&qty=3,2');
  mark('link');
  await quantities.first().selectOption('5');
  await el('#close-board').click();
  await el('.collection-grid [data-save="' + second + '"]').click();
  await page.waitForFunction(() => document.querySelector('#saved-total').textContent === '1');
  await page.goto(link);
  mark('opened');
  const counts = () => quantities.evaluateAll((nodes) => nodes.map((node) => node.value));
  for (let i = 0; i < 2; i++) {
    await el('#import-board').click();
    await el('#board-result')
      .filter({ hasText: /this request 3, saved 5/ })
      .waitFor();
    assert.deepEqual(await counts(), ['3', '2']);
    assert.match(await el('#board-result').innerText(), /this request 3, saved 5/);
    assert.equal(await el('#board-url').inputValue(), link);
    mark(i ? 'reimport' : 'import');
  }

  const checkChat = async (selector) => {
    const text = new URL(await el(selector).getAttribute('href')).searchParams.get('text');
    assert.deepEqual(text.match(/× \d+/g), ['× 3', '× 2']);
    assert.deepEqual(
      text.match(/TIA-[a-z0-9-]+/g),
      pair.map((id) => 'TIA-' + id),
    );
  };
  await checkChat('#board-chat');
  await el('#compare-board').click();
  await el('#comparison table').waitFor();
  mark('comparison');
  await el('#comparison-quote').click();
  await el('#quote [data-send]:enabled').waitFor();
  assert.equal(await el('#quote [name=designs]').inputValue(), pair.join(','));
  assert.equal(await el('#quote [name=quantities]').inputValue(), '3,2');
  await checkChat('#quote [data-chat]');
  mark('quote');
  await page.keyboard.press('Escape');
  await el('#board-contact').click();
  await el('#enquiry [data-lines] select').first().waitFor();
  await el('#enquiry [data-send]:enabled').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('source'), 'shared');
  assert.equal(await el('#enquiry [name=designs]').inputValue(), pair.join(','));
  assert.equal(await el('#enquiry [name=quantities]').inputValue(), '3,2');
  await checkChat('#contact-chat');
  await checkChat('#enquiry .chat-fallback');
  mark('contact');
  await page.goto(link);
  await el('#import-board').click();
  await el('#view-personal').click();
  await el('#board-items select').first().waitFor();
  assert.deepEqual(await counts(), ['5', '2']);
  mark('personal');
  await el('#board-contact').click();
  assert.equal(new URL(page.url()).searchParams.get('source'), 'personal');
}

async function resume(page, base) {
  const el = (s) => page.locator(s);
  await page.goto(base + '/contact/?designs=' + first + ',absent-example&qty=3,2&source=shared');
  await el('#enquiry [data-remove]').waitFor();
  const area = el('#enquiry [name=area]');
  const note = el('#enquiry-message');
  await note.fill('Synthetic note');
  await el('#enquiry [data-brief] summary').click();
  await area.fill('Sample district');
  await el('#enquiry [data-remove]').click();
  await el('#contact-chat[href]').waitFor();
  assert.equal(await area.inputValue(), 'Sample district');
  assert.equal(await note.inputValue(), 'Synthetic note');
  await el('#enquiry [data-lines] select').selectOption('4');
  assert.equal(await area.inputValue(), '');
  await el('#enquiry [data-brief] summary').click();
  await area.fill('Another district');
  assert(!page.url().includes('district'));
  await page.reload();
  await el('#enquiry [data-lines] select').waitFor();
  await el('#enquiry [data-send]:enabled').waitFor();
  assert.equal(await el('#enquiry [name=quantities]').inputValue(), '4');
  assert.equal(await area.inputValue(), 'Another district');
  assert.equal(await note.inputValue(), '');
  await el('#enquiry [data-lines] select').selectOption('3');
  assert.equal(await area.inputValue(), 'Sample district');
  for (const target of ['#contact-chat', '#enquiry .chat-fallback']) {
    const text = new URL(await el(target).getAttribute('href')).searchParams.get('text');
    assert(text.includes('Sample district') && text.includes('× 3') && !text.includes('Another district'));
  }
}

async function drafts(page, base) {
  for (const quick of [false, true]) {
    const selection = pair.join(',') + '&qty=3,2';
    await page.goto(base + (quick ? '/shop/#compare=' : '/contact/?designs=') + selection);
    if (quick) await page.locator('#comparison-quote').click();
    const form = page.locator(quick ? '#quote' : '#enquiry');
    await form.locator('[data-lines] select').first().waitFor();
    await form.locator('[data-send]:enabled').waitFor();
    const qty = form.locator('[data-lines] select').first();
    const note = form.locator('textarea');
    const area = form.locator('[name=area]');
    const time = form.locator('[name=appointment]');
    const estimates = new Map();
    for (const n of [3, 4, 3, 4]) {
      await qty.selectOption(String(n));
      const saved = estimates.has(n);
      const district = 'District ' + n;
      const appointment = '2099-05-0' + n + 'T10:00';
      const message = 'Private note ' + n;
      assert.equal(await note.inputValue(), saved ? message : '');
      assert.equal(await area.inputValue(), saved ? district : '');
      assert.equal(await time.inputValue(), saved ? appointment : '');
      assert.equal(await form.locator('[name=quantities]').inputValue(), n + ',2');
      const estimate = await form.locator('[data-estimate]').innerText();
      if (saved) assert.equal(estimate, estimates.get(n));
      else {
        estimates.set(n, estimate);
        await form.locator('[data-brief] summary').click();
        await area.fill(district);
        await form.locator('.consultation summary').click();
        await time.fill(appointment);
        await note.fill(message);
      }
      for (const selector of quick ? ['#quote [data-chat]'] : ['#contact-chat', '#enquiry .chat-fallback']) {
        const text = new URL(await page.locator(selector).getAttribute('href')).searchParams.get('text');
        assert(text.includes('× ' + n) && text.includes('× 2'));
        assert(!/Private note|2099-05/.test(text));
        if (!quick) assert(text.includes(district));
      }
    }
  }
}

async function lookup(page, base) {
  const calls = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/shop/catalogue') calls.push(url.searchParams);
  });
  await page.goto(base + '/contact/?designs=' + pair.join(',') + '&qty=2,3');
  await page.locator('#enquiry [data-lines] select').first().waitFor();
  await page.locator('#enquiry [data-send]:enabled').waitFor();
  assert.equal(calls.length, 1);
  assert.deepEqual([...calls[0]], [['designs', pair.join(',')]]);
  assert.equal(await page.locator('#enquiry [name=quantities]').inputValue(), '2,3');
}

export const selectionJourneys = { repair, importBoard, resume, drafts, lookup };
export async function runSelectionJourney(browser, base, width, journey, diagnostics = {}) {
  const started = performance.now();
  const trace = { width, last: 'start', statuses: {}, failure: null };
  let page;
  try {
    page = await readOnlyPage(browser, base, { viewport: { width, height: 850 } });
    page.setDefaultTimeout(15000);
    if (journey === importBoard)
      page.on('response', (response) => {
        if (new URL(response.url()).origin !== new URL(base).origin) return;
        const status = response.status();
        trace.statuses[status] = (trace.statuses[status] || 0) + 1;
      });
    await journey(page, base, (step) => {
      trace.last = step;
    });
    trace.last = 'complete';
  } catch (error) {
    trace.failure =
      error?.name === 'TimeoutError' ? 'timeout' : error?.code === 'ERR_ASSERTION' ? 'assertion' : 'browser';
    throw error;
  } finally {
    if (journey === importBoard) diagnostics[width] = { ...trace, elapsedMs: Math.round(performance.now() - started) };
    await page?.context().close();
  }
}

// Synthetic local fixtures only. Hosted checks never write browser storage directly.
export async function checkSelectionLimits(browser, base, products) {
  const ids = products.slice(0, 13).map((p) => p.id);
  const page = await readOnlyPage(browser, base);
  const el = (s) => page.locator(s);
  try {
    await page.goto(base + '/shop/');
    await page.evaluate((ids) => localStorage.setItem('tia-designs-v1', ids.join(',')), ids.slice(0, 11));
    await page.reload();
    await page.goto(base + '/shop/#board=' + ids.slice(11).join(','));
    await el('#import-board').click();
    await el('#board-result')
      .filter({ hasText: /1 space left/ })
      .waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('tia-designs-v1')), ids.slice(0, 11).join(','));
    await el('#board-items input').last().uncheck();
    await el('#import-board').click();
    await el('#view-personal').click();
    assert.equal(await el('#board-items input').count(), 12);
    await el('#board-items input').first().uncheck();
    await el('#close-board').click();
    await page.goto(base + '/shop/#board=' + ids[0]);
    await el('#import-board').click();
    await el('#board-result')
      .filter({ hasText: /unselected/ })
      .waitFor();
    await el('#view-personal').click();
    assert(!(await el('#board-items input').first().isChecked()));
    await el('#close-board').click();
    for (const accept of [false, true]) {
      await page.goto(base + '/contact/?designs=' + first + '&qty=3');
      await el('#enquiry [data-lines] select').waitFor();
      const area = el('#enquiry [name=area]');
      if (!(await area.isVisible())) await el('#enquiry [data-brief] summary').click();
      await area.fill('Saved district');
      await page.goto(base + '/contact/?designs=' + first + ',missing-line&qty=3,1');
      await el('#enquiry [data-remove]').waitFor();
      if (!(await area.isVisible())) await el('#enquiry [data-brief] summary').click();
      await area.fill('Current district');
      await el('#enquiry-message').fill('Current notes');
      let prompted = false;
      page.once('dialog', async (d) => {
        prompted = true;
        await (accept ? d.accept() : d.dismiss());
      });
      await el('#enquiry [data-remove]').click();
      await el('#enquiry [data-send]:enabled').waitFor();
      assert(prompted);
      assert.equal(await area.inputValue(), accept ? 'Current district' : 'Saved district');
      assert.equal(await el('#enquiry-message').inputValue(), accept ? 'Current notes' : '');
    }
  } finally {
    await page.context().close();
  }
}
