// Read the English Pages.csv export locally. Discard query strings and fragments.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const sectors = Object.fromEntries(
  [
    'apartments',
    'villas',
    'retail-spaces',
    'offices-workspaces',
    'restaurants-cafes',
    'hotels-resorts',
    'renovation-makeovers',
    'fit-out-custom-joinery',
  ].map((id) => [
    '/spaces/' + id + '/',
    JSON.parse(readFileSync('src/content/sectors/' + id + '.json')).planning.seoTitle,
  ]),
);
sectors['/shop/category/bathroom/'] = 'Bathroom designs';
function summarise(csv) {
  const [header, ...lines] = csv
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/);
  assert(
    /^(Top pages|Page),Clicks,Impressions,CTR,Position$/i.test(header.replaceAll('"', '')),
    'Use the English Pages.csv export for one date range',
  );
  const totals = new Map();
  for (const line of lines) {
    if (!line.trim()) continue;
    const fields = Array.from(line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g), (m) =>
      m[1].replace(/^"|"$/g, '').replaceAll('""', '"'),
    );
    assert.equal(fields.length, 5, 'Expected five columns');
    const url = new URL(fields[0]);
    if (url.hostname !== 'tiadecors.com' && url.hostname !== 'www.tiadecors.com') continue;
    const path = url.pathname.replace(/\/+$/, '') + '/';
    if (!Object.hasOwn(sectors, path)) continue;
    const [clicks, impressions, position] = [fields[1], fields[2], fields[4]].map((v) => Number(v.replaceAll(',', '')));
    assert(
      [clicks, impressions, position].every((n) => Number.isFinite(n) && n >= 0),
      'Invalid metric',
    );
    const row = totals.get(path) ?? { clicks: 0, impressions: 0, weight: 0 };
    row.clicks += clicks;
    row.impressions += impressions;
    row.weight += position * impressions;
    totals.set(path, row);
  }
  return Object.keys(sectors).map((path) => {
    const r = totals.get(path);
    return {
      path,
      clicks: r?.clicks ?? null,
      impressions: r?.impressions ?? null,
      ctr: r?.impressions ? ((100 * r.clicks) / r.impressions).toFixed(2) + '%' : null,
      position: r?.impressions ? (r.weight / r.impressions).toFixed(2) : null,
    };
  });
}
if (process.argv[2] === '--test') {
  const [a, b] = summarise(
    'Top pages,Clicks,Impressions,CTR,Position\nhttps://tiadecors.com/spaces/apartments/?x=a,2,10,20%,8\nhttps://tiadecors.com/spaces/apartments,1,30,3%,4',
  );
  assert.equal(a.position, '5.00');
  assert.equal(a.ctr, '7.50%');
  assert.equal(b.clicks, null);
} else {
  assert(process.argv[2], 'Pass a path to Pages.csv');
  const current = summarise(readFileSync(process.argv[2], 'utf8'));
  const prior = process.argv[3] && summarise(readFileSync(process.argv[3], 'utf8'));
  console.table(
    current.map((r, i) => ({
      ...r,
      clickChange: prior && prior[i].clicks !== null && r.clicks !== null ? r.clicks - prior[i].clicks : null,
    })),
  );
}
