// First-party conversion counter.
//
// Cloudflare Web Analytics (already enabled with automatic install) reports
// pageviews and performance but has no custom events, so enquiry submissions
// and WhatsApp/phone/email clicks are counted here instead. Only daily
// aggregates are stored: Asia/Dubai day, event name and sanitised pathname.
// No cookies, IP addresses, user agents, referrers, query strings or form
// contents are recorded, and counts are only readable in the
// Access-protected admin dashboard.
//
// Counts are inherently inflatable by a determined bot replaying the beacon
// endpoint; the endpoint's same-origin, enum and size checks keep casual
// abuse out, and the numbers should be read as directional, not audited.

export const CONVERSION_EVENTS = [
  'enquiry_start',
  'enquiry_exit',
  'enquiry',
  'phone',
  'email',
  'whatsapp',
  'category',
] as const;
export type ConversionEvent = (typeof CONVERSION_EVENTS)[number];

const MAX_PATH_LENGTH = 160;

// Memoise table creation per isolate, like the shop store's ensureReady().
const readyByDb = new WeakMap<D1Database, Promise<void>>();
function ensureTable(db: D1Database): Promise<void> {
  let pending = readyByDb.get(db);
  if (!pending) {
    pending = db
      .batch([
        db.prepare(
          `CREATE TABLE IF NOT EXISTS conversion_counts (
            day TEXT NOT NULL,
            event TEXT NOT NULL CHECK(event IN ('enquiry_start','enquiry_exit','enquiry','phone','email','whatsapp','category')),
            path TEXT NOT NULL,
            count INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (day, event, path)
          )`,
        ),
        db.prepare('CREATE INDEX IF NOT EXISTS conversion_counts_day ON conversion_counts(day)'),
      ])
      .then(() => undefined);
    readyByDb.set(db, pending);
    pending.catch(() => {
      if (readyByDb.get(db) === pending) readyByDb.delete(db);
    });
  }
  return pending;
}

// The studio's calendar day, so "today" in the dashboard matches Dubai time
// rather than UTC. en-CA formats as YYYY-MM-DD.
const dubaiDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dubai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export const dubaiDay = (date = new Date()) => dubaiDayFormat.format(date);

export function shiftDay(day: string, offset: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function isConversionEvent(value: unknown): value is ConversionEvent {
  return typeof value === 'string' && (CONVERSION_EVENTS as readonly string[]).includes(value);
}

// Accept only a plain site pathname: no query, hash, scheme, backslashes,
// whitespace or control characters. Trailing slashes are normalised away
// (except the root) so /contact and /contact/ aggregate together. Admin and
// API paths never convert and are rejected to keep junk rows out.
export function sanitisePath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_PATH_LENGTH) return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  if (/[\s\\?#\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.split('/').some((segment) => segment === '..' || segment === '.')) return null;
  const path = value.length > 1 ? value.replace(/\/+$/, '') : value;
  if (path === '/admin' || path.startsWith('/admin/') || path === '/api' || path.startsWith('/api/')) return null;
  return path;
}

export async function recordConversion(db: D1Database, event: ConversionEvent, path: string) {
  await ensureTable(db);
  await db
    .prepare(
      `INSERT INTO conversion_counts (day, event, path, count) VALUES (?, ?, ?, 1)
       ON CONFLICT(day, event, path) DO UPDATE SET count = count + 1`,
    )
    .bind(dubaiDay(), event, path)
    .run();
}

export interface ConversionSummary {
  today: string;
  events: { event: ConversionEvent; today: number; last7: number; last30: number }[];
  topPaths: { path: string; event: ConversionEvent; count: number }[];
}

export async function conversionSummary(db: D1Database): Promise<ConversionSummary> {
  await ensureTable(db);
  const today = dubaiDay();
  const since7 = shiftDay(today, -6);
  const since30 = shiftDay(today, -29);
  const totals = await db
    .prepare(
      `SELECT event,
         SUM(CASE WHEN day = ? THEN count ELSE 0 END) AS today,
         SUM(CASE WHEN day >= ? THEN count ELSE 0 END) AS last7,
         SUM(count) AS last30
       FROM conversion_counts WHERE day >= ? GROUP BY event`,
    )
    .bind(today, since7, since30)
    .all<{ event: ConversionEvent; today: number; last7: number; last30: number }>();
  const byEvent = new Map(totals.results.map((row) => [row.event, row]));
  const paths = await db
    .prepare(
      `SELECT path, event, SUM(count) AS count FROM conversion_counts
       WHERE day >= ? AND event IN (${CONVERSION_EVENTS.map(() => '?').join(',')}) GROUP BY path, event ORDER BY count DESC, path LIMIT 10`,
    )
    .bind(since30, ...CONVERSION_EVENTS)
    .all<{ path: string; event: ConversionEvent; count: number }>();
  return {
    today,
    events: CONVERSION_EVENTS.map((event) => {
      const row = byEvent.get(event);
      return { event, today: row?.today ?? 0, last7: row?.last7 ?? 0, last30: row?.last30 ?? 0 };
    }),
    topPaths: paths.results,
  };
}
