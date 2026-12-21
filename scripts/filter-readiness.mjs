// The header can paint before the compact catalogue arrives. The server's
// unfiltered fallback must never count as a successful filtered sample.
export async function checkBathroomResults(page) {
  await page.waitForFunction(
    () => {
      const loading = document.querySelector('#loading-index');
      return (
        loading?.textContent.includes('unavailable') ||
        (!loading && performance.getEntriesByName('shop-filters-ready').length > 0)
      );
    },
    undefined,
    { timeout: 10000 },
  );
  if (await page.locator('#loading-index').count()) throw new Error('Live filters unavailable');
  const card = page.locator('.collection-grid .shop-item[data-shop-id]:visible').first();
  const category = await card.evaluate((el) => el.closest('[data-category]')?.dataset.category, undefined, {
    timeout: 3000,
  });
  if (category !== 'Bathroom') throw new Error('First visible design is outside Bathroom');
}
