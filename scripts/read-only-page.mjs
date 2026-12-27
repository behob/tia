// Each page owns a fresh context. Keep synthetic visits out of conversion
// reports and block third-party calls, service workers and form submissions.
export async function readOnlyPage(browser, base, options = {}) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options, serviceWorkers: 'block' });
  const origin = new URL(base).origin;
  await page.route('**/*', (route) => {
    const req = route.request();
    return req.method() === 'GET' && new URL(req.url()).origin === origin ? route.continue() : route.abort();
  });
  return page;
}
