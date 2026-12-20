import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { accessSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';

const [output, baseline] = process.argv.slice(2);
assert(output, 'Usage: npm run audit:paints -- <new-directory> [standard-baseline-directory]');
const cli = resolve(process.env.LIGHTHOUSE_CLI ?? '.astro/lab/node_modules/lighthouse/cli/index.js');
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const pages = { home: 'https://tiadecors.com/', design: 'https://tiadecors.com/blog/tag/design/' };
const visits = Object.keys(pages).flatMap((page) => ['h3', 'h2'].map((protocol) => ({ page, protocol })));
const plan = Array.from({ length: 5 }, (_, index) =>
  (index % 2 ? visits.toReversed() : visits).map(({ page, protocol }) => ({
    url: pages[page],
    protocol,
    id: `${page}-${protocol}-${index + 1}`,
  })),
).flat();

function validate(report, visit, profile) {
  const doc = report.audits['network-requests'].details.items[0];
  assert.equal(report.lighthouseVersion, '13.8.0');
  assert.equal(report.runtimeError, undefined);
  assert.equal(report.finalDisplayedUrl, visit.url);
  assert.equal(doc.url, visit.url);
  assert.equal(doc.statusCode, 200);
  assert.equal(doc.protocol, visit.protocol);
  assert.deepEqual(report.configSettings.blockedUrlPatterns ?? [], []);
  assert.equal(report.configSettings.throttling.rttMs, 150);
  assert.equal(report.configSettings.throttling.cpuSlowdownMultiplier, 4);
  assert.equal(report.configSettings.formFactor, 'mobile');
  assert.equal(report.configSettings.throttlingMethod, 'simulate');
  assert.deepEqual(report.configSettings.precomputedLanternData, profile);
  assert(Number.isFinite(report.categories.performance.score));
}

// Derive one profile from an independent, balanced set of standard audits.
// Keep every score and calculate the relative RTT before taking medians.
function calibrate(directory) {
  const additionalRttByOrigin = {};
  const serverResponseTimeByOrigin = {};
  for (const visit of plan) {
    const report = read(join(directory, visit.id + '.json'));
    validate(report, visit, null);
    const audits = report.audits;
    const timings = audits['network-rtt'].details.items;
    assert(timings.some((item) => item.origin === new URL(visit.url).origin));
    const min = Math.min(...timings.map((item) => item.rtt));
    for (const { origin, rtt } of timings) {
      (additionalRttByOrigin[origin] ??= []).push(rtt - min);
    }
    for (const { origin, serverResponseTime } of audits['network-server-latency'].details.items) {
      (serverResponseTimeByOrigin[origin] ??= []).push(serverResponseTime);
    }
  }
  for (const table of [additionalRttByOrigin, serverResponseTimeByOrigin]) {
    for (const [origin, values] of Object.entries(table)) {
      assert(values.length === plan.length && values.every(Number.isFinite), 'Incomplete data for ' + origin);
      values.sort((a, b) => a - b);
      const mid = values.length / 2;
      table[origin] = (values[mid - 1] + values[mid]) / 2;
    }
  }
  return { additionalRttByOrigin, serverResponseTimeByOrigin };
}

const resolver = 'https://cloudflare-dns.com/dns-query{?dns}';
function checkDns(path) {
  const {
    constants: { logEventTypes: types },
    events,
  } = read(path);
  const query = events.find(
    (e) => e.type === types.DNS_TRANSACTION && e.params?.hostname === 'tiadecors.com' && e.params.query_type === 65,
  );
  assert(
    query &&
      events.some(
        (e) =>
          e.type === types.DNS_TRANSACTION_RESPONSE && e.source.id === query.source.id && e.params?.answer_count > 0,
      ),
    'Missing HTTPS DNS answer',
  );
  assert(
    events.some(
      (e) =>
        e.type === types.HOST_RESOLVER_MANAGER_JOB &&
        e.params?.host === 'https://tiadecors.com' &&
        e.params.secure_dns_mode === 2,
    ),
    'Expected a secure resolver job',
  );
  const config = events.findLast((e) => e.type === types.DNS_CONFIG_CHANGED && +e.time <= +query.time)?.params;
  const configuredTemplates = config?.doh_config?.templates;
  const templates =
    typeof configuredTemplates === 'string'
      ? [configuredTemplates]
      : Array.isArray(configuredTemplates)
        ? configuredTemplates
        : [];
  // Chromium 153 reports one template per server. Validate every reported endpoint.
  const servers = config?.doh_config?.servers;
  if (servers !== undefined) assert(Array.isArray(servers), 'Unexpected DNS server configuration');
  const endpoints = [...templates, ...(servers ?? []).map((server) => server?.template)];
  const isCloudflareDoh =
    endpoints.length > 0 &&
    endpoints.every((template) => {
      if (typeof template !== 'string') return false;

      let url;
      try {
        url = new URL(template.replace('{?dns}', ''));
      } catch (error) {
        if (error instanceof TypeError) return false;
        throw error;
      }

      return (
        url.protocol === 'https:' &&
        url.hostname === 'cloudflare-dns.com' &&
        url.port === '' &&
        url.pathname === '/dns-query' &&
        url.username === '' &&
        url.password === ''
      );
    });
  assert(config?.secure_dns_mode === 2 && isCloudflareDoh, 'Expected strict Cloudflare DNS over HTTPS');
}

async function measure(visit, profile) {
  const dir = mkdtempSync(join(tmpdir(), 'tia-paints-'));
  const log = join(dir, 'netlog.json');
  const reportPath = resolve(output, visit.id + '.json');
  let browser;
  try {
    writeFileSync(
      join(dir, 'Local State'),
      JSON.stringify({ dns_over_https: { mode: 'secure', templates: resolver } }),
    );
    browser = await chromium.launchPersistentContext(dir, {
      channel: 'chromium',
      args: [
        '--disable-gpu',
        '--remote-debugging-port=0',
        '--log-net-log=' + log,
        ...(visit.protocol === 'h2' ? ['--disable-quic'] : []),
      ],
    });
    await browser.pages()[0].waitForLoadState();
    const port = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split(/\s/)[0];
    await promisify(execFile)(
      process.execPath,
      [
        cli,
        visit.url,
        '--port=' + port,
        '--only-categories=performance',
        '--output=json',
        '--output-path=' + reportPath,
        '--quiet',
        ...(profile ? ['--precomputed-lantern-data-path=' + resolve(output, 'profile.json')] : []),
      ],
      { timeout: 95000 },
    );
    await browser.close();
    browser = undefined;
    checkDns(log);
    const report = read(reportPath);
    validate(report, visit, profile);
    const a = report.audits;
    const observed = a.metrics.details.items[0];
    return [
      visit.id,
      Math.round(report.categories.performance.score * 100),
      a['first-contentful-paint'].numericValue,
      a['largest-contentful-paint'].numericValue,
      observed.observedFirstContentfulPaint,
      observed.observedLargestContentfulPaint,
    ];
  } finally {
    await browser?.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
  }
}

const profile = baseline ? calibrate(baseline) : null;
accessSync(cli);
mkdirSync(output);
if (profile) writeFileSync(join(output, 'profile.json'), JSON.stringify(profile, null, 2));
console.log(profile ? 'Controlled simulation only' : 'Standard Lighthouse');
const rows = ['visit,score,FCP,LCP,observedFCP,observedLCP'];
for (const visit of plan) {
  const row = await measure(visit, profile);
  console.log(row.join(','));
  rows.push(row.join(','));
  writeFileSync(join(output, 'paints.csv'), rows.join('\n') + '\n');
}
