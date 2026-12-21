import { ensureDecisions, quoteState } from './pipeline.ts';
import { dubaiDay, shiftDay } from '../conversions.ts';
import { validEntry } from '../entryPages.ts';

// Independent of the original conversion totals. Old installations bootstrap
// this optional aggregate on first use, just like conversion_counts.
const ready = new WeakMap<D1Database, Promise<void>>();
function ensureEntries(db: D1Database) {
  let pending = ready.get(db);
  if (!pending) {
    pending = db
      .prepare(
        `CREATE TABLE IF NOT EXISTS entry_counts (
      day TEXT NOT NULL, page TEXT NOT NULL, signal TEXT NOT NULL, count INTEGER NOT NULL,
      PRIMARY KEY(day,page,signal))`,
      )
      .run()
      .then(() => undefined);
    ready.set(db, pending);
    pending.catch(() => ready.delete(db));
  }
  return pending;
}

export async function recordEntry(db: D1Database, page: string, signal: string) {
  if (!validEntry(page, signal)) return false;
  await ensureEntries(db);
  await db
    .prepare(
      'INSERT INTO entry_counts(day,page,signal,count) VALUES(?,?,?,1) ON CONFLICT(day,page,signal) DO UPDATE SET count=count+1',
    )
    .bind(dubaiDay(), page, signal)
    .run();
  return true;
}

interface Entry {
  page: string;
  visits: number;
  starts: number;
  exits: number;
  sent: number;
  chats: number;
}
export async function entryReport(db: D1Database, today: string) {
  await ensureEntries(db);
  return (
    await db
      .prepare(
        `SELECT page,
    sum(iif(signal='visit',count,0)) visits,sum(iif(signal='enquiry_start',count,0)) starts,
    sum(iif(signal='enquiry_exit',count,0)) exits,sum(iif(signal='enquiry',count,0)) sent,
    sum(iif(signal='whatsapp',count,0)) chats FROM entry_counts
    WHERE day BETWEEN ? AND ? AND signal NOT LIKE 'search_%' GROUP BY page ORDER BY sent DESC,starts DESC,visits DESC,page`,
      )
      .bind(shiftDay(today, -29), today)
      .all<Entry>()
  ).results;
}

interface Outcome {
  kind: 'channel' | 'studio' | 'design';
  label: string;
  leads: number;
  qualified: number;
  won: number;
  quoted: number;
  accepted: number;
  quoteWins: number;
  value: number | null;
  valued: number;
}
export function rate(n: number, d: number) {
  return d ? ((100 * n) / d).toFixed(1) + '%' : '—';
}
export async function outcomeReport(db: D1Database, today: string) {
  await ensureDecisions(db);
  // A multi-design enquiry belongs to each design, but only once to its channel.
  return (
    await db
      .prepare(
        `WITH leads AS (
      SELECT reference,source,studio_path,designs,status,${quoteState} AS decision,value_fils
      FROM enquiries WHERE received BETWEEN ? AND ?
    ), dimensions AS (
      SELECT reference,'channel' kind,source label FROM leads
      UNION ALL SELECT reference,'studio',studio_path FROM leads WHERE studio_path IS NOT NULL AND studio_path!=''
      UNION ALL SELECT DISTINCT l.reference,'design',j.value FROM leads l,json_each(l.designs) j WHERE j.type='text'
    )
    SELECT kind,label,count(*) leads,sum(status IN ('confirmed','won')) qualified,sum(status='won') won,
      sum(decision IN ('sent','negotiating','accepted')) quoted,sum(decision='accepted') accepted,
      sum(decision IN ('sent','negotiating','accepted') AND status='won') quoteWins,
      sum(CASE WHEN status='won' THEN value_fils END) value,
      count(CASE WHEN status='won' THEN value_fils END) valued
    FROM dimensions JOIN leads USING(reference) GROUP BY kind,label
    ORDER BY kind,qualified DESC,won DESC,leads DESC,label`,
      )
      .bind(shiftDay(today, -29), today)
      .all<Outcome>()
  ).results;
}

export async function searchQuality(db: D1Database, today: string) {
  await ensureEntries(db);
  return db
    .prepare(
      `SELECT coalesce(sum(iif(signal IN ('search_hit','search_empty'),count,0)),0) searches,
    coalesce(sum(iif(signal='search_empty',count,0)),0) empty,
    coalesce(sum(iif(signal='search_enquiry',count,0)),0) enquiries
    FROM entry_counts WHERE day BETWEEN ? AND ? AND page='/shop'`,
    )
    .bind(shiftDay(today, -29), today)
    .first<{ searches: number; empty: number; enquiries: number }>();
}
