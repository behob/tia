import assert from 'node:assert/strict';
import { readOnlyPage } from './read-only-page.mjs';

export async function checkHomeKeyboard(browser, base) {
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const page = await readOnlyPage(browser, base, { reducedMotion });
    page.setDefaultTimeout(15000);
    const press = (key) => page.keyboard.press(key);
    const active = async (selector) => {
      await page
        .waitForFunction((selector) => {
          const el = document.activeElement;
          if (!el?.matches(selector) || el.closest('[inert], [aria-hidden=true]')) return false;
          const box = el.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return el.contains(hit) && el.checkVisibility({ opacityProperty: true });
        }, selector)
        .catch(async (error) => {
          console.error(
            reducedMotion,
            page.viewportSize(),
            selector,
            await page.evaluate(() => {
              const el = document.activeElement;
              return [el.tagName, el.getBoundingClientRect().toJSON(), el.closest('.swiper-slide')?.className];
            }),
          );
          throw error;
        });
    };
    const project = '.project-carousel h3 a';
    const next = '.project-controls [data-next]';
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base + '/');
      await page.waitForSelector('.antra-slider.swiper-initialized');
      const first = page.locator('.hero-actions a').first();
      await first.focus();
      await press('Tab');
      await active('.hero-actions .browse');
      await press('ArrowRight');
      await active('.antra-slider .swiper-slide:nth-child(2) a');
      await press('ArrowLeft');
      await active('.hero-actions a');
      await press('Tab');
      await press('Tab');
      await active('.work-heading a');
      await press('Tab');
      await active('.project-controls button:first-child');
      const visible = page.locator('.project-carousel .swiper-slide:not([inert]) h3 a');
      const initial = await visible.first().getAttribute('href');
      await press('Enter');
      assert.notEqual(await visible.first().getAttribute('href'), initial);
      await press('Tab');
      await active(next);
      await press('Enter');
      assert.equal(await visible.first().getAttribute('href'), initial);
      const reached = new Set();
      const count = width > 1024 ? 3 : 1;
      for (let i = 0; i < 5 - count; i++) {
        await press('Tab');
        await active(project);
        reached.add(await page.evaluate(() => document.activeElement.pathname));
        await press('Shift+Tab');
        await active(next);
        await press('Enter');
      }
      assert.equal(await visible.count(), count);
      for (let i = 0; i < count; i++) {
        await press('Tab');
        await active(project);
        reached.add(await page.evaluate(() => document.activeElement.pathname));
      }
      await press('Tab');
      await active('.service-section a');
      await press('Shift+Tab');
      await active(project);
      assert.equal(reached.size, 5);
      await page.setViewportSize({ width: 800, height: 844 });
      await page.waitForFunction(
        () => document.querySelectorAll('.project-carousel .swiper-slide:not([inert])').length === 2,
      );
    }
    await page.close();
  }
  console.log('Homepage keyboard navigation passed at 320, 390 and 1440 with both motion preferences.');
}
