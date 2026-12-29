import assert from 'node:assert/strict';

export async function checkQuoteSelection(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  await page.addInitScript(() => {
    window.turnstile = {
      render(_, opts) {
        opts.callback('mock-security');
        return 'mock';
      },
      reset() {},
    };
  });
  await page.route('**/api/mail', (route) => route.fulfill({ status: 200, body: 'Test success' }));
  await page.route('**/api/conversion', (route) => route.fulfill({ status: 204 }));
  await page.route('**/api/demand', (route) => route.fulfill({ status: 204 }));
  const board = page.locator('#open-board');
  const boxes = page.locator('#board-items input');
  const qty = page.locator('#board-items select').first();
  const message = page.locator('#quote-message');
  const quote = page.locator('#board-quote');
  const refs = page.locator('#quote [name=designs]');
  const escape = () => page.keyboard.press('Escape');
  const total = /35,350/;
  const category = base + '/shop/category/bathroom/';
  const quick = page.locator('.collection-grid [data-quick]');
  const checkFirst = async (count) => {
    await message.waitFor();
    assert.equal((await refs.inputValue()).split(',').length, count);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'quote-name');
    assert(
      await page.locator('#quote-name').evaluate((input) => {
        const rect = input.getBoundingClientRect(),
          drawer = input.closest('dialog');
        return (
          rect.top >= 0 && rect.bottom <= innerHeight && !drawer.scrollTop && drawer.scrollWidth <= drawer.clientWidth
        );
      }),
    );
  };
  await page.goto(category);
  const hearts = page.locator('.collection-grid [data-save]');
  for (let i = 0; i < 3; i++) await hearts.nth(i).click();
  const ids = await hearts.evaluateAll((nodes) => nodes.slice(0, 12).map((node) => node.dataset.save));
  const pair = ids.slice(0, 2).join(',');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : width === 390 ? 844 : 700 });
    await quick.first().click();
    await checkFirst(1);
    await escape();
    assert(await quick.first().evaluate((el) => el === document.activeElement));
    await board.click();
    await boxes.nth(2).check();
    await quote.click();
    await checkFirst(3);
    await escape();
    assert(await quote.evaluate((el) => el === document.activeElement));
    await boxes.nth(2).uncheck();
    await qty.selectOption('3');
    await page.locator('#compare-board').click();
    await page.locator('#comparison table').waitFor();
    await page.locator('#comparison-quote').click();
    assert.equal(await refs.inputValue(), pair);
    assert.equal(await message.inputValue(), '');
    assert.match(await page.locator('.quote-context').innerText(), total);
    await page.locator('#quote-close').click();
    assert(await page.locator('#comparison-quote').evaluate((el) => el === document.activeElement));
    assert(await page.locator('#comparison table').isVisible());
    await page.locator('#compare-board').click();
    assert.equal(await boxes.count(), 3);
    assert.equal(await boxes.nth(2).isChecked(), false);
    assert.equal(await qty.inputValue(), '3');
    assert.match(await page.locator('#board-budget').innerText(), total);
    const share = await page.locator('#board-url').inputValue();
    assert.equal(share, base + '/shop/#board=' + pair + '&qty=3,1');
    const chat = new URL(await page.locator('#board-chat').getAttribute('href')).searchParams.get('text');
    assert.match(chat, total);
    assert(chat.includes(share) && !chat.includes(ids[2]));
    await quote.click();
    assert.equal(await refs.inputValue(), pair);
    await escape();
    await escape();
  }
  await board.click();
  await quote.click();
  await message.fill('note for three units');
  await escape();
  await qty.selectOption('2');
  await quote.click();
  assert.equal(await message.inputValue(), '');
  assert.equal(await page.locator('#quote [data-lines] select').first().inputValue(), '2');
  await escape();
  await qty.selectOption('3');
  await quote.click();
  assert.equal(await message.inputValue(), 'note for three units');
  await escape();
  await escape();
  const notes = ['first private note', 'second private note'];
  for (const [index, note] of notes.entries()) {
    await quick.nth(index).click();
    assert.equal(await refs.inputValue(), ids[index]);
    await message.fill(note);
    await escape();
  }
  for (const [index, note] of notes.entries()) {
    await quick.nth(index).click();
    assert.equal(await message.inputValue(), note);
    await escape();
  }
  await quick.first().click();
  assert.equal(await message.inputValue(), 'first private note');
  await page.locator('#quote [data-chat][href]').waitFor();
  assert(!(await page.locator('#quote [data-chat]').getAttribute('href')).includes('private'));
  assert(!(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes('private note'))));
  for (const [name, value] of [
    ['fullname', 'Example visitor'],
    ['phone', '0000000000'],
    ['email', 'visitor@example.test'],
  ])
    await page.locator('#quote [name=' + name + ']').fill(value);
  await page.locator('#quote .consultation summary').click();
  await page.locator('#quote-appointment').fill('2000-01-01T10:00');
  await page.locator('#quote .consultation summary').click();
  await page.locator('#quote [type=submit]').click();
  assert(await page.locator('#quote-appointment').isVisible());
  await page.locator('#quote-appointment').fill('');
  await page.locator('#quote [type=submit]').click();
  await page.locator('#quote .form-feedback.success').waitFor();
  await escape();
  await quick.first().click();
  assert.equal(await message.inputValue(), '');
  await escape();
  await board.click();
  await page.locator('#board-contact').click();
  await page.waitForFunction(() => document.querySelector('#enquiry [data-estimate]')?.textContent.includes('35,350'));
  assert.equal(await page.locator('#enquiry [name=designs]').inputValue(), pair);
  assert.match(new URL(await page.locator('#contact-chat').getAttribute('href')).searchParams.get('text'), total);
  await page.goto(base + '/shop/#board=' + pair + '&qty=8,2');
  await qty.waitFor();
  assert.equal(await qty.inputValue(), '8');
  await escape();
  await page.waitForURL(base + '/shop/');
  const shared = base + '/shop/?q=kitchen#compare=' + pair + '&qty=3,2';
  await page.goto(shared);
  const comparison = page.locator('#comparison table');
  const request = page.locator('#comparison-quote');
  await comparison.waitFor();
  await page.evaluate(() => history.replaceState({ ...history.state, marker: 44 }, ''));
  await request.click();
  await message.fill('shared private note');
  await escape();
  assert(await comparison.isVisible());
  assert(await request.evaluate((el) => document.activeElement === el));
  assert.deepEqual(await page.locator('#board-items select').evaluateAll((els) => els.map((el) => el.value)), [
    '3',
    '2',
  ]);
  await request.click();
  assert.equal(await message.inputValue(), 'shared private note');
  await page.locator('#quote-close').click();
  assert(await comparison.isVisible());
  await page.locator('#close-board').click();
  await page.waitForURL(base + '/shop/?q=kitchen');
  assert.equal(await page.evaluate(() => history.state.marker), 44);
  await page.reload();
  await board.waitFor();
  assert(await page.locator('#design-board').isHidden());
  await page.goto(category);
  await page.goBack();
  await board.waitFor();
  assert.equal(page.url(), base + '/shop/?q=kitchen');
  assert(await page.locator('#design-board').isHidden());
  await page.goto(base + '/shop/#board=missing-design&qty=4&section=one');
  await page.getByText('Design unavailable', { exact: true }).waitFor();
  assert(await quote.isHidden());
  await escape();
  await page.waitForURL(base + '/shop/#section=one');
  await page.goto(shared);
  await comparison.waitFor();
  await request.click();
  for (const [name, value] of [
    ['fullname', 'Example visitor'],
    ['phone', '0000000000'],
    ['email', 'visitor@example.test'],
  ])
    await page.locator('#quote [name=' + name + ']').fill(value);
  await page.locator('#quote [type=submit]').click();
  await page.locator('#quote .form-feedback.success').waitFor();
  await escape();
  await page.waitForURL(base + '/shop/?q=kitchen');
  assert(await page.locator('#design-board').isHidden());
  await board.click();
  assert.equal(await qty.inputValue(), '3');
  assert(!(await boxes.nth(2).isChecked()));
  await page.locator('#toggle-board').click();
  await page.locator('#toggle-board').click();
  await escape();
  await board.click();
  assert.equal(await page.locator('#board-items input:checked').count(), 0);
  assert(await quote.isHidden());
  await page.locator('#board-items button').last().click();
  await boxes.nth(2).waitFor({ state: 'detached' });
  assert.equal(await boxes.count(), 2);
  assert(await quote.isHidden());
  await escape();
  await page.goto(base + '/shop/#board=' + ids.join(','));
  await boxes.first().waitFor();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : width === 390 ? 844 : 700 });
    if (!(await quote.isVisible())) await page.reload();
    await quote.click();
    await checkFirst(12);
    await escape();
  }
  await page.close();
}
