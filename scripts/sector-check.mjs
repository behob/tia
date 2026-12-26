import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

export async function checkSectors(browser, base) {
  const files = readdirSync('src/content/sectors')
    .filter((name) => name.endsWith('.json'))
    .sort();
  assert.equal(files.length, 8);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 1000,
      reducedMotion: 'reduce',
    });
    await page.route('**/*', (r) =>
      r
        .request()
        .url()
        .startsWith(base + '/')
        ? r.continue()
        : r.abort(),
    );
    for (const file of files) {
      const slug = file.slice(0, -5);
      const { title, intro } = JSON.parse(readFileSync('src/content/sectors/' + file, 'utf8'));
      const label = slug + ' ' + width;
      await page.goto(base + '/spaces/' + slug + '/');
      await page.evaluate(() => document.fonts.ready);
      const quote = page.locator('.sector-hero .quote');
      const work = page.locator('.sector-hero .work');
      const box = await quote.boundingBox();
      const projectBox = await work.boundingBox();
      assert(projectBox.y + projectBox.height <= height && projectBox.height >= 44, label + ' project');
      console.log(label, Math.round(box.y));
      if (process.env.SECTOR_SCREENSHOTS)
        await page.screenshot({ path: '.astro/site-verification/' + slug + '-' + width + '.png' });
      assert(box.y > 0 && box.y + box.height <= height && box.height >= 44, label);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ' overflow');
      assert.equal(await page.locator('main h1').count(), 1, label);
      await page.locator('.sector-hero img').evaluate((img) => img.decode());
      assert.equal(await work.getAttribute('href'), '/portfolio/' + intro.project + '/');
      await page.locator('main').focus();
      await page.keyboard.press('Tab');
      assert(await quote.evaluate((a) => a === document.activeElement), label + ' keyboard focus');
      await page.keyboard.press('Tab');
      assert(await work.evaluate((a) => a === document.activeElement), label + ' project focus');
      if (slug === 'apartments') {
        const project = '/portfolio/' + intro.project + '/';
        if (width < 1000) await work.tap();
        else await page.keyboard.press('Enter');
        await page.waitForURL(base + project);
        const title = (await page.locator('main h1').textContent()).trim();
        const action = page.getByRole('navigation', { name: 'Project actions' }).locator('a').first();
        if (width < 1000) await action.tap();
        else await action.press('Enter');
        await page.waitForURL('**/contact/?topic=*#enquiry');
        assert.equal(await page.locator('#enquiry [name=studio]').inputValue(), project);
        assert((await page.locator('#enquiry-message').inputValue()).includes(title));
        assert.equal(await page.evaluate(() => sessionStorage.getItem('tia-entry-page')), '/spaces/apartments');
        await page.goBack();
        assert.equal(page.url(), base + project);
        await page.goBack();
        await work.focus();
      }
      await page.keyboard.press('Shift+Tab');
      if (width < 1000) await quote.tap({ timeout: 4000 });
      else await page.keyboard.press('Enter');
      await page.waitForURL(base + '/contact/?topic=' + encodeURIComponent(title) + '#enquiry', { timeout: 5000 });
      await page.waitForFunction((t) => document.querySelector('#enquiry-message')?.value.includes(t), title, {
        timeout: 5000,
      });
    }
    await page.close();
  }
}
