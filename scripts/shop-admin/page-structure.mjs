import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readOnlyPage } from '../read-only-page.mjs';

export async function checkPageStructure(browser, base) {
  const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
  for (const width of [320, 1440]) {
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
