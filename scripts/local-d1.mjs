import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getPlatformProxy, unstable_splitSqlQuery } from 'wrangler';

export async function localD1(t) {
  // Keep local D1 independent of the shared Wrangler dev registry and its permissions.
  const registry = mkdtempSync(join(tmpdir(), 'tia-forms-'));
  const previous = process.env.CLOUDFLARE_DEV_REGISTRY_PATH;
  process.env.CLOUDFLARE_DEV_REGISTRY_PATH = registry;
  let proxy;
  t.after(async () => {
    if (previous === undefined) delete process.env.CLOUDFLARE_DEV_REGISTRY_PATH;
    else process.env.CLOUDFLARE_DEV_REGISTRY_PATH = previous;
    await proxy?.dispose();
    rmSync(registry, { recursive: true, force: true });
  });
  proxy = await getPlatformProxy({
    configPath: 'scripts/wrangler.forms.json',
    persist: { path: join(registry, 'state') },
    remoteBindings: false,
  });
  const db = proxy.env.SHOP_DB;
  for (const file of readdirSync('migrations')
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    const sql = readFileSync('migrations/' + file, 'utf8');
    await db.batch(unstable_splitSqlQuery(sql).map((statement) => db.prepare(statement)));
  }
  return db;
}
