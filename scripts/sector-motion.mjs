import assert from 'node:assert/strict';
import { readOnlyPage } from './read-only-page.mjs';
import { readFileSync, readdirSync } from 'node:fs';
export async function checkSectorMotion(browser, base) {
  const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
  const slugs = readdirSync('src/content/sectors')
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));
  for (const width of [320, 390, 1440]) {
    const p = await readOnlyPage(browser, base, { hasTouch: width < 1000, viewport: { width, height: 900 } });
    p.setDefaultTimeout(7500);
    try {
      for (const slug of slugs) {
        await p.goto(base + '/spaces/' + slug + '/');
        await p.evaluate(() => document.fonts.ready);
        const list = p.locator('.blog-carousel-2,.blog-carousel-3');
        if (await list.count()) {
          await list.scrollIntoViewIfNeeded();
          await p.waitForFunction(
            () => document.querySelector('.blog-carousel-2,.blog-carousel-3').swiper?.initialized,
          );
          const state = () =>
            list.evaluate((el) => [
              el.swiper.activeIndex,
              el.swiper.params.speed,
              el.swiper.isLocked,
              el.swiper.autoplay?.running,
            ]);
          const initial = await state();
          assert.equal(initial[1], 0);
          assert(!initial[3]);
          const next = p.getByRole('button', { name: 'Next article', exact: true });
          if (initial[2]) assert.equal(await list.locator('[inert]').count(), 0);
          else {
            await next.focus();
            for (let i = 0; i < (await list.locator('.swiper-slide').count()); i++) {
              await next.press('Enter');
              await p.keyboard.press('Tab');
              assert(
                await list.evaluate(
                  (el) => el.contains(document.activeElement) && !document.activeElement.closest('[inert]'),
                ),
              );
              await p.keyboard.press('Shift+Tab');
              assert(await next.evaluate((el) => document.activeElement === el));
            }
            if (width < 1000) await next.tap();
          }
          await p.emulateMedia({ reducedMotion: 'no-preference' });
          await p.waitForFunction(
            () => document.querySelector('.blog-carousel-2,.blog-carousel-3').swiper.params.speed > 0,
          );
          await p.emulateMedia({ reducedMotion: 'reduce' });
          await p.waitForFunction(
            () => document.querySelector('.blog-carousel-2,.blog-carousel-3').swiper.params.speed === 0,
          );
          if (slug === 'villas' && width === 390) {
            const before = await state();
            await p.waitForTimeout(10000);
            assert.deepEqual(await state(), before);
          }
        } else await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.65));
        await p.waitForFunction(() => {
          const el = document.querySelector('#scroll-percentage');
          return !el || getComputedStyle(el).opacity === '1';
        });
        await p.waitForTimeout(500);
        await p.evaluate(axe);
        const issues = await p.evaluate(async () =>
          (await window.axe.run({ runOnly: ['color-contrast'] })).violations.flatMap((v) =>
            v.nodes.map((n) => n.target.join(' ')),
          ),
        );
        console.log('Sector', slug, width, issues);
        assert(!issues.includes('#scroll-percentage-value') && !issues.includes('.skill-text'));
      }
    } finally {
      await p.context().close();
    }
  }
}
