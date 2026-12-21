import { ensureDesk, planChanges, validDate } from './salesDesk.ts';
import { dubaiDay } from '../conversions.ts';

export const statuses = ['new', 'contacted', 'confirmed', 'won', 'closed'];
export const lostReasons = ['budget', 'timing', 'scope', 'unresponsive', 'other'];
export const quotations = ['sent', 'negotiating', 'accepted'];
// Keep the historical quotation CHECK constraint intact. An accepted quote
// remains sent for older readers, with the decision recorded separately.
const ready = new WeakMap<D1Database, Promise<void>>();
export function ensureDecisions(db: D1Database) {
  let pending = ready.get(db);
  if (!pending) {
    pending = db
      .prepare(
        'CREATE TABLE IF NOT EXISTS accepted_quotes(reference TEXT PRIMARY KEY REFERENCES enquiries(reference) ON DELETE CASCADE)',
      )
      .run()
      .then(() => undefined);
    ready.set(db, pending);
    pending.catch(() => ready.delete(db));
  }
  return pending;
}
export const quoteState =
  "CASE WHEN quotation='sent' AND EXISTS (SELECT 1 FROM accepted_quotes a WHERE a.reference=enquiries.reference) THEN 'accepted' ELSE quotation END";
export const outstanding = '(' + quoteState + ") IN ('sent','negotiating') AND status NOT IN ('won','closed')";

export const channels = ['form', 'whatsapp', 'crm'];

export async function writeLead(db: D1Database, input: Record<string, unknown>) {
  const { reference, revision, status, date, quotation = '', value = '', reason = '', design = '' } = input;
  if (input.recover === true) {
    if (typeof reference !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(reference)) return 400;
    const result = await db
      .prepare(
        `INSERT INTO enquiries(reference,received,designs,source)
         SELECT reference,received,'[]','form' FROM accepted_forms WHERE reference=?
         ON CONFLICT(reference) DO NOTHING`,
      )
      .bind(reference)
      .run();
    return result.meta.changes ? 200 : 409;
  }
  if (
    typeof reference !== 'string' ||
    !/^[a-f0-9-]{36}$/.test(reference) ||
    !validDate(date) ||
    typeof value !== 'string' ||
    (value !== '' && !/^\d{1,9}(?:\.\d{1,2})?$/.test(value))
  )
    return 400;
  const fils = value === '' ? null : Math.round(Number(value) * 100);
  if (input.create === true) {
    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(reference) ||
      typeof design !== 'string'
    )
      return 400;
    const id = design.trim().replace(/^TIA-/i, '').toLowerCase();
    if (id && !/^[a-z0-9-]{1,80}$/.test(id)) return 400;
    const result = await db
      .prepare(
        `INSERT INTO enquiries(reference,received,designs,source,value_fils,follow_up)
  SELECT ?1,?2,CASE WHEN ?3='' THEN '[]' ELSE json_array(?3) END,'whatsapp',?4,?5
  WHERE ?3='' OR EXISTS(SELECT 1 FROM shop_products WHERE id=?3 AND status='published')
  ON CONFLICT(reference) DO NOTHING`,
      )
      .bind(reference, dubaiDay(), id, fils, date || null)
      .run();
    if (result.meta.changes) return 200;
    return (await db.prepare('SELECT 1 FROM enquiries WHERE reference=?').bind(reference).first()) ? 409 : 400;
  }
  if (
    typeof revision !== 'number' ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    typeof status !== 'string' ||
    !statuses.includes(status) ||
    typeof quotation !== 'string' ||
    (quotation && !quotations.includes(quotation)) ||
    typeof reason !== 'string' ||
    (reason && !lostReasons.includes(reason))
  )
    return 400;
  const changes = planChanges(db, input, reference, revision as number);
  if (!changes) return 400;
  await Promise.all([ensureDesk(db), ensureDecisions(db)]);
  // Every write checks the same revision before the final update increments it.
  const decision =
    quotation === 'accepted'
      ? db.prepare(
          'INSERT OR IGNORE INTO accepted_quotes SELECT reference FROM enquiries WHERE reference=? AND revision=?',
        )
      : db.prepare(
          'DELETE FROM accepted_quotes WHERE reference IN (SELECT reference FROM enquiries WHERE reference=? AND revision=?)',
        );
  const results = await db.batch([
    ...changes,
    decision.bind(reference, revision),
    db
      .prepare(
        'UPDATE enquiries SET status=?,follow_up=?,quotation=?,value_fils=?,lost_reason=?,revision=revision+1 WHERE reference=? AND revision=?',
      )
      .bind(
        status,
        date || null,
        quotation === 'accepted' ? 'sent' : quotation,
        fils,
        status === 'closed' ? reason : '',
        reference,
        revision,
      ),
  ]);
  return results[results.length - 1].meta.changes ? 200 : 409;
}

export interface Month {
  month: string;
  source: string;
  received: number;
  confirmed: number;
  won: number;
  lost: number;
  outstanding: number;
  accepted: number;
  quoted: number;
  missing_reason: number;
  open_value: number | null;
  won_value: number | null;
}
export async function monthlyReport(db: D1Database) {
  await ensureDecisions(db);
  const report = await db
    .prepare(
      `SELECT substr(received,1,7) AS month,source,count(*) AS received,
 sum(status='confirmed') AS confirmed,sum(status='won') AS won,sum(status='closed') AS lost,
 sum(${outstanding}) AS outstanding,
        sum(quotation!='') AS quoted,sum((${quoteState})='accepted') AS accepted,
        sum(status='closed' AND lost_reason='') AS missing_reason,
 sum(CASE WHEN ${outstanding} THEN value_fils END) AS open_value,
 sum(CASE WHEN status='won' THEN value_fils END) AS won_value
 FROM enquiries WHERE received BETWEEN date(?1,'start of month','-5 months') AND ?1
 GROUP BY substr(received,1,7),source ORDER BY month DESC,source`,
    )
    .bind(dubaiDay())
    .all<Month>();
  return report.results;
}
