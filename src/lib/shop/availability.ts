type Family = 'category' | 'detail' | 'catalogue' | 'shop' | 'sitemap' | 'directory';
type Operation = 'initialize' | 'revision' | 'taxonomy' | 'landings' | 'items' | 'media' | 'mapping';

export function shopTrace(route: Family) {
  let operation: Operation = 'mapping';
  let start = Date.now();
  return {
    begin(next: Operation) {
      operation = next;
      start = Date.now();
    },
    failed(error: unknown) {
      const message = error instanceof Error ? error.message : '';
      const quota = /free tier daily row (read|write) limit/i.exec(message);
      const category = quota
        ? 'daily-' + quota[1].toLowerCase() + '-limit'
        : error instanceof SyntaxError
          ? 'mapping'
          : /different request|I\/O context/i.test(message)
            ? 'request-context'
            : /timeout|timed out/i.test(message)
              ? 'timeout'
              : /overload|busy/i.test(message)
                ? 'busy'
                : /D1_ERROR|SQLITE/i.test(message)
                  ? 'database'
                  : /not initialised/i.test(message)
                    ? 'uninitialized'
                    : 'other';
      console.warn(
        JSON.stringify({
          event: 'shop-read',
          route,
          operation,
          category,
          durationMs: Date.now() - start,
          release: import.meta.env?.TIA_REVISION || 'local',
          outcome: route === 'shop' ? 'fallback-200' : '503',
        }),
      );
    },
  };
}

export function unavailable() {
  return new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Shop temporarily unavailable</title><main><h1>Shop temporarily unavailable.</h1><p>Please try again shortly or <a href="/contact/">contact the studio</a>.</p></main></html>',
    {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/html; charset=utf-8' },
    },
  );
}

// Never share pending request-bound I/O. The initializer guards concurrent seeds in D1.
const ready = new WeakSet<D1Database>();
export async function ensureInitialized(
  db: D1Database,
  initializeIfNeeded: (db: D1Database) => Promise<void>,
): Promise<void> {
  if (ready.has(db)) return;
  await initializeIfNeeded(db);
  ready.add(db);
}
