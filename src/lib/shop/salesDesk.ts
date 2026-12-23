import { dubaiDay, shiftDay } from '../conversions.ts';

const ready = new WeakMap<D1Database, Promise<void>>();
export function ensureDesk(db: D1Database) {
  let promise = ready.get(db);
  if (!promise) {
    promise = db
      .batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS lead_plan(
    reference TEXT PRIMARY KEY REFERENCES enquiries(reference) ON DELETE CASCADE,
    owner TEXT NOT NULL DEFAULT '', closing TEXT, probability INTEGER CHECK(probability BETWEEN 0 AND 100), review TEXT)`),
        db.prepare(`CREATE TABLE IF NOT EXISTS lead_history(
    id INTEGER PRIMARY KEY, reference TEXT NOT NULL REFERENCES enquiries(reference) ON DELETE CASCADE,
    occurred TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, event TEXT NOT NULL)`),
        db.prepare('CREATE INDEX IF NOT EXISTS history_by_lead ON lead_history(reference,id)'),
        db.prepare(`CREATE TRIGGER IF NOT EXISTS lead_stage_history AFTER UPDATE OF status ON enquiries
    WHEN OLD.status!=NEW.status BEGIN INSERT INTO lead_history(reference,event) VALUES(NEW.reference,OLD.status||' to '||NEW.status); END`),
        db.prepare(`CREATE TRIGGER IF NOT EXISTS lead_quote_history AFTER INSERT ON studio_quotes
    BEGIN INSERT INTO lead_history(reference,event) VALUES(NEW.reference,'Estimate saved, revision '||NEW.version); END`),
      ])
      .then(() => undefined);
    ready.set(db, promise);
    promise.catch(() => ready.delete(db));
  }
  return promise;
}

export function validDate(date: unknown) {
  return (
    typeof date === 'string' &&
    (!date ||
      (/^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Number.isFinite(Date.parse(date)) &&
        new Date(date).toISOString().slice(0, 10) === date))
  );
}

export function ownerName(value: unknown) {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length <= 60 && !/[\p{C}]/u.test(name) ? name : null;
}

export function planChanges(db: D1Database, input: Record<string, unknown>, ref: string, revision: number) {
  const statements: D1PreparedStatement[] = [];
  const gate = 'SELECT reference FROM enquiries WHERE reference=? AND revision=?';
  const fields = ['owner', 'closing', 'probability'] as const;
  for (const key of fields) {
    if (!(key in input)) continue;
    const raw = input[key];
    if (typeof raw !== 'string') return null;
    let value: string | number | null = raw || null;
    if (key === 'owner') {
      value = ownerName(raw);
      if (value === null) return null;
    } else if (key === 'probability') {
      if (raw && !/^(100|[1-9]?\d)$/.test(raw)) return null;
      value = raw === '' ? null : Number(raw);
    } else if (!validDate(raw)) return null;
    statements.push(
      db
        .prepare(
          'INSERT INTO lead_plan(reference,' +
            key +
            ') SELECT reference,? FROM enquiries WHERE reference=? AND revision=? ON CONFLICT(reference) DO UPDATE SET ' +
            key +
            '=excluded.' +
            key,
        )
        .bind(value, ref, revision),
    );
  }
  statements.push(
    db
      .prepare(
        'INSERT INTO lead_history(reference,event) SELECT reference,? FROM enquiries WHERE reference IN (' + gate + ')',
      )
      .bind(
        'Pipeline saved · ' + String(input.quotation || 'not sent') + (input.date ? ' · follow-up ' + input.date : ''),
        ref,
        revision,
      ),
  );
  return statements;
}

export const latestExpiry =
  '(SELECT expires FROM studio_quotes q WHERE q.reference=enquiries.reference ORDER BY version DESC LIMIT 1)';
export const activeLead = "status NOT IN ('won','closed')";
export const unanswered = 'NOT EXISTS (SELECT 1 FROM accepted_quotes a WHERE a.reference=enquiries.reference)';
export function deadlines(today: string) {
  return { today, soon: shiftDay(today, 7) };
}

export async function salesDesk(db: D1Database, today = dubaiDay()) {
  await ensureDesk(db);
  const { soon } = deadlines(today);
  const summary = await db
    .prepare(
      `WITH open AS (
 SELECT value_fils,owner,closing,probability,CASE WHEN ${unanswered} THEN ${latestExpiry} END expiry
 FROM enquiries LEFT JOIN lead_plan USING(reference) WHERE ${activeLead})
 SELECT count(*) total,count(*) FILTER(WHERE coalesce(owner,'')='') unassigned,
 count(*) FILTER(WHERE expiry<?1) expired,count(*) FILTER(WHERE expiry BETWEEN ?1 AND ?2) expiring,
 count(*) FILTER(WHERE value_fils IS NULL OR probability IS NULL OR closing IS NULL) incomplete,
 count(*) FILTER(WHERE closing<?1) slipped FROM open`,
    )
    .bind(today, soon)
    .first<{
      total: number;
      unassigned: number;
      expired: number;
      expiring: number;
      incomplete: number;
      slipped: number;
    }>();
  const months = await db
    .prepare(
      `SELECT substr(closing,1,7) month,count(*) deals,sum(value_fils) gross,
 sum(round(value_fils*probability/100.0)) weighted FROM enquiries JOIN lead_plan USING(reference)
 WHERE ${activeLead} AND closing>=? AND value_fils IS NOT NULL AND probability IS NOT NULL GROUP BY month ORDER BY month`,
    )
    .bind(today)
    .all<{ month: string; deals: number; gross: number; weighted: number }>();
  return { summary, months: months.results };
}

export function parseExportRequest(data: FormData) {
  const reference = data.get('reference'),
    revision = data.get('revision');
  if (
    data.get('confirm') !== 'export-one' ||
    typeof reference !== 'string' ||
    !/^[a-z0-9-]{1,80}$/.test(reference) ||
    typeof revision !== 'string' ||
    !/^\d{1,10}$/.test(revision)
  )
    return null;
  return { reference, revision: Number(revision) };
}

export async function exportCustomer(db: D1Database, data: FormData) {
  const parsed = parseExportRequest(data);
  if (!parsed) return null;
  await ensureDesk(db);
  const [result] = await db.batch([
    db
      .prepare(
        `SELECT e.reference,e.received,e.source,e.status,c.name,c.phone,c.location,c.brief,c.design,
 (SELECT count(*) FROM crm_photos WHERE reference=e.reference) photo_count
 FROM enquiries e JOIN crm_details c USING(reference) WHERE e.reference=? AND e.revision=?`,
      )
      .bind(parsed.reference, parsed.revision),
    db
      .prepare(
        `INSERT INTO lead_history(reference,event) SELECT reference,'Customer export requested' FROM enquiries JOIN crm_details USING(reference) WHERE reference=? AND revision=?`,
      )
      .bind(parsed.reference, parsed.revision),
  ]);
  return result.results[0] ?? null;
}
