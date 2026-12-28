import assert from 'node:assert/strict';
import { readOnlyPage } from '../read-only-page.mjs';

// No submissions, screenshots, traces or raw Playwright errors in release evidence.
export async function checkEnquiryRelease(browser, base) {
  let passed = 0;
  for (const width of [320, 390, 1440]) {
    const page = await readOnlyPage(browser, base, { viewport: { width, height: 900 } });
    page.setDefaultTimeout(12000);
    let step = 'isolation';
    try {
      await page.goto(base + '/shop/category/bathroom/');
      const quick = page.locator('.collection-grid [data-quick]');
      const quote = page.locator('#quote');
      const field = (name) => quote.locator('[name=' + name + ']');
      const close = () => page.keyboard.press('Escape');
      const preview = page.locator('#chat-preview');
      const guide = page.locator('#chat-guide');
      const chat = page.locator('.collection-grid [data-chat=card]');
      await quick.first().click();
      await quote.locator('[data-brief] summary').click();
      await field('area').fill('Sample district');
      await quote.locator('.consultation summary').click();
      await field('appointment').fill('2099-05-01T10:00');
      await close();
      await quick.nth(1).click();
      assert(!(await field('area').inputValue()) && !(await field('appointment').inputValue()));
      await close();
      await quick.first().click();
      assert.equal(await field('area').inputValue(), 'Sample district');
      assert.equal(await field('appointment').inputValue(), '2099-05-01T10:00');
      await page.locator('#quote-message').fill('Private test note');
      await quote.locator('[data-chat]').click();
      const text = await preview.innerText();
      assert(text.includes('Sample district') && !/Private test note|2099-05/.test(text));
      assert.equal(new URL(await guide.locator('a').getAttribute('href')).searchParams.get('text'), text);
      await guide.locator('footer button').click();
      await close();
      step = 'draft';
      await chat.first().click();
      await guide.locator('summary').click();
      await guide.locator('[name=dimensions]').fill('4 x 5 m');
      await close();
      await chat.first().click();
      assert((await preview.innerText()).includes('4 x 5 m'));
      await close();
      await chat.nth(1).click();
      await page.locator('#chat-choice [data-replace]').click();
      assert(!(await preview.innerText()).includes('4 x 5 m'));
      await guide.locator('footer button').click();
      step = 'quantities';
      const ids = await page.locator('.collection-grid [data-save]').evaluateAll((els) =>
        els
          .slice(0, 2)
          .map((el) => el.dataset.save)
          .join(','),
      );
      await page.goto(base + '/shop/#compare=' + ids + '&qty=3,2');
      await page.locator('#comparison-quote').click();
      await page.locator('#quote-message').fill('Edited note');
      assert.equal(await field('designs').inputValue(), ids);
      assert.equal(await field('quantities').inputValue(), '3,2');
      await close();
      await page.locator('#board-contact').click();
      await page.locator('#enquiry [data-lines] select').first().waitFor();
      await page.locator('#enquiry-message').fill('Edited note');
      assert.equal(await page.locator('#enquiry [name=designs]').inputValue(), ids);
      assert.equal(await page.locator('#enquiry [name=quantities]').inputValue(), '3,2');
      step = 'search';
      await page.goto(base + '/search/');
      const search = page.locator('#site-query');
      await search.fill('Coastal Harmony Home');
      const links = page.locator('[data-search-item]:visible h2 a');
      assert.equal(await links.count(), 10);
      assert.equal(new Set(await links.allTextContents()).size, 10);
      for (const term of ['pricing', 'privacy']) {
        await search.fill(term);
        assert(await page.locator('[data-search-item] a[href="/' + term + '/"]').isVisible());
      }
      passed++;
    } catch {
      throw new Error('Enquiry release check failed at ' + width + 'px (' + step + ')');
    } finally {
      await page.context().close();
    }
  }
  return { passed };
}
