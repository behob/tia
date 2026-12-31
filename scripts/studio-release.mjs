import assert from 'node:assert/strict';

// Both environments use production canonicals. Only request known paths on the selected Worker.
const site = 'https://tiadecors.com';
const originals = ['/services/architectural-design/', '/portfolio/coastal-harmony-home-commercial-2/'];

export async function checkStudioRelease(get, target) {
  for (const path of [
    '/admin/',
    '/admin/api',
    '/admin/blog/',
    '/admin/studio/',
    '/admin/services/',
    '/admin/portfolio/',
    '/admin/media/',
    '/admin/crm/',
    '/admin/crm-api',
    '/admin/quote/',
  ]) {
    const response = await get(path);
    // The existing production WAF challenges admin requests outside the UAE.
    // Do not accept an arbitrary 403: require Cloudflare's documented challenge marker.
    if (
      target === 'production' &&
      response.status === 403 &&
      response.headers.get('cf-mitigated') === 'challenge' &&
      response.headers.get('content-type')?.startsWith('text/html')
    ) {
      console.log(path + ' protected by Cloudflare challenge; Access redirect check deferred to an eligible browser');
      continue;
    }
    assert.equal(response.status, target === 'production' ? 302 : 403, path + ' unexpected access status');
    if (response.status === 302) {
      const location = new URL(response.headers.get('location') || '', site);
      assert(
        location.protocol === 'https:' && location.hostname.endsWith('.cloudflareaccess.com'),
        path + ' Access redirect',
      );
    }
  }
  const sitemap = '/studio-sitemap.xml';
  const response = await get(sitemap);
  assert.equal(response.status, 200, sitemap);
  const xml = await response.text();
  assert(!xml.includes('/admin/'), sitemap + ' contains private routes');
  for (const path of originals) {
    assert(xml.includes('<loc>' + site + path + '</loc>'), sitemap + ' missing ' + path);
    const page = await get(path);
    assert.equal(page.status, 200, path);
    const html = await page.text();
    assert(html.includes('<link rel="canonical" href="' + site + path + '"'), path + ' canonical');
    const links = [...html.matchAll(/<a\b[^>]*\shref="(\/contact\/\?[^"]*#enquiry)"/g)];
    assert(
      links.some(([, href]) => new URL(href.replaceAll('&amp;', '&'), site).searchParams.get('studio') === path),
      path + ' missing enquiry attribution',
    );
  }
}
