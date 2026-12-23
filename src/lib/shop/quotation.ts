import { ensureDesk } from './salesDesk.ts';
import { dubaiDay } from '../conversions';

export interface Line {
  description: string;
  quantity: number;
  unit: number;
}
export interface Estimate {
  version: number;
  issued: string;
  expires: string;
  items: string;
  discount: number;
  total: number;
  number: number;
}
export const amount = (value: number) => (value / 100).toFixed(2);
export function price(raw: string) {
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(raw)) return NaN;
  const [whole, fraction = ''] = raw.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
export function calculation(data: FormData) {
  const lines = data.getAll('description'),
    qty = data.getAll('quantity'),
    units = data.getAll('unit');
  if (!lines.length || lines.length > 30 || lines.length !== qty.length || lines.length !== units.length) return null;
  const items: Line[] = [];
  let subtotal = 0;
  for (const [i, label] of lines.entries()) {
    const unit = price(String(units[i]));
    if (
      typeof label !== 'string' ||
      !label.trim() ||
      label.length > 160 ||
      /[\r\n]/.test(label) ||
      !Number.isInteger(unit) ||
      !/^[1-9]\d{0,3}$/.test(String(qty[i]))
    )
      return null;
    const quantity = Number(qty[i]);
    subtotal += unit * quantity;
    if (subtotal > 99999999999) return null;
    items.push({ description: label.trim(), quantity, unit });
  }
  const discount = price(String(data.get('discount') || '0'));
  if (!Number.isInteger(discount) || discount > subtotal) return null;
  return { items, subtotal, discount, total: subtotal - discount };
}
export async function saveEstimate(db: D1Database, data: FormData) {
  const proposal = calculation(data);
  const field = (key: string) => String(data.get(key) ?? '');
  const reference = field('reference'),
    revision = field('revision'),
    expires = field('expires'),
    follow = field('follow');
  const day = dubaiDay();
  const valid = (date: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date;
  if (
    !proposal ||
    !/^[a-z0-9-]{1,80}$/.test(reference) ||
    !/^\d{1,10}$/.test(revision) ||
    !valid(expires) ||
    expires < day ||
    (follow && !valid(follow))
  )
    return 400;
  await ensureDesk(db);
  const result = await db
    .prepare(
      `INSERT INTO studio_quotes(reference,version,issued,expires,follow_up,items,discount,total)
 SELECT reference,(SELECT coalesce(max(version),0)+1 FROM studio_quotes q WHERE q.reference=e.reference),?,?,?,?,?,?
 FROM enquiries e WHERE reference=? AND revision=? AND status NOT IN ('won','closed')`,
    )
    .bind(
      day,
      expires,
      follow || null,
      JSON.stringify(proposal.items),
      proposal.discount,
      proposal.total,
      reference,
      Number(revision),
    )
    .run();
  return result.meta.changes ? 200 : 409;
}
