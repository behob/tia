import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

export async function checkProjects(browser, base, widths = [320, 390, 768, 1440]) {
  const dir = 'src/content/portfolio/';
  const projects = readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(dir + file, 'utf8')));
  assert.equal(projects.length, 17);
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : width === 390 ? 844 : width === 768 ? 1024 : 900 },
      hasTouch: width < 1000,
      reducedMotion: 'reduce',
    });
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === base && r.request().method() === 'GET' ? r.continue() : r.abort(),
    );
    for (const project of projects) {
      const path = project.listingGroup === 'legacy' ? '/portfolio-details/' : '/portfolio/' + project.slug + '/';
      const res = await page.goto(base + path);
      assert.equal(res.status(), 200, path);
      await page.evaluate(() => document.fonts.ready);
      const actions = page.getByRole('navigation', { name: 'Project actions' });
      const links = actions.locator('a');
      assert.equal(await links.count(), 3, path);
      if (project.listingGroup === 'legacy') {
        await page.locator('main h1').evaluate((heading) => {
          heading.textContent = 'Long project title ' + 'W'.repeat(90);
        });
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' overflow');
      assert(
        await links.evaluateAll((items) => items.every((item) => item.getBoundingClientRect().height >= 44)),
        path,
      );
      if (process.env.PROJECT_SCREENSHOTS && project.order === 0)
        await page.screenshot({ path: '.astro/site-verification/' + project.slug + width + '.png' });
      await links.nth(1).press('Enter');
      assert.equal(new URL(page.url()).hash, '#project-outcome');
      await links.nth(2).click();
      assert.equal(new URL(page.url()).hash, '#project-ideas');
      const ideas = page.locator('#project-ideas a');
      assert.equal(await ideas.count(), 3);
      assert(
        await ideas.evaluateAll((items) =>
          items.every((a) => a.pathname.startsWith('/shop/category/') && a.getBoundingClientRect().height >= 44),
        ),
      );
      if (process.env.PROJECT_SCREENSHOTS && project.order === 0)
        await page.screenshot({ path: '.astro/site-verification/ideas-' + project.slug + width + '.png' });
      if (width < 1000) await links.first().tap();
      else await links.first().press('Enter');
      await page.waitForURL('**/contact/?topic=*#enquiry', { timeout: 5000 });
      await page.waitForFunction((path) => document.querySelector('#enquiry [name=studio]')?.value === path, path, {
        timeout: 5000,
      });
      assert((await page.locator('#enquiry-message').inputValue()).includes(project.title), path);
      if (project.listingGroup === 'legacy') {
        await page.goBack();
        assert.equal(page.url(), base + path + '#project-ideas');
        assert(await ideas.first().isVisible());
      }
    }
    await page.close();
    console.log(projects.length, 'project pages passed at', width);
  }
}
