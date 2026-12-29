import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readOnlyPage } from '../read-only-page.mjs';

export async function checkPageStructure(browser, base) {
  const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
  for (const width of [320, 1440]) {
    const plain = await readOnlyPage(browser, base, { viewport: { width, height: 850 }, javaScriptEnabled: false });
    try {
      for (const path of ['/shop/category/bathroom/', '/blog/transforming-spaces-into-dream-dwellings/']) {
        await plain.goto(base + path);
        const levels = await plain
          .locator('main :is(h1,h2,h3,h4,h5,h6)')
          .evaluateAll((nodes) => nodes.map((n) => Number(n.tagName[1])));
        assert(levels.includes(2) && levels.every((n, i) => n <= (levels[i - 1] ?? 0) + 1), path + ' heading outline');
      }
    } finally {
      await plain.context().close();
    }
    const page = await readOnlyPage(browser, base, { viewport: { width, height: 850 } });
    try {
      for (const path of [
        '/',
        '/about/',
        '/pricing/',
        '/service/',
        '/portfolio/luxury-skyline-residential/',
        '/search/?q=design',
        '/contact/?topic=Premium%20Plan',
        '/shop/?category=Bathroom',
        '/shop/category/bathroom/',
        '/blog/transforming-spaces-into-dream-dwellings/',
      ]) {
        await page.goto(base + path);
        await page.evaluate(axe);
        const issues = await page.evaluate(async () => {
          const result = await window.axe.run({ runOnly: ['heading-order', 'region', 'color-contrast'] });
          return result.violations.flatMap((rule) => rule.nodes.map((node) => rule.id + ' ' + node.target));
        });
        assert.deepEqual(issues, [], width + path + ' ' + issues.join(', '));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + path);
        await page.keyboard.press('Tab');
        assert(await page.locator('.skip-link').evaluate((link) => link === document.activeElement), width + path);
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.activeElement.id === 'main-content', null, { timeout: 3000 });
      }
    } finally {
      await page.context().close();
    }
  }
}
