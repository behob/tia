import { dubaiDay } from '../conversions.ts';
import { estimateLabel, priceLabel, unitFils } from './catalogue.ts';

export interface RequestedLine {
  id: string;
  quantity: number;
  unitFils: number | null;
}

export async function publishedLines(db: D1Database, ids: string[], amounts: string[]) {
  const { results } = await db
    .prepare("SELECT id,price FROM shop_products WHERE status='published' AND id IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(ids))
    .all<{ id: string; price: number | null }>();
  const prices = new Map(results.map(({ id, price }) => [id, unitFils(price)]));
  if (!ids.every((id) => prices.has(id))) return null;
  return ids.map((id, i) => ({ id, quantity: Number(amounts[i]), unitFils: prices.get(id)! }));
}

export function lineSummary(lines: RequestedLine[]) {
  if (!lines.length) return 'General';
  const totals = lines.map((line) => (line.unitFils === null ? null : line.unitFils * line.quantity));
  return [
    ...lines.map(
      ({ id, quantity }, i) =>
        'TIA-' + id + ' × ' + quantity + ' · ' + priceLabel(totals[i] === null ? null : totals[i] / 100),
    ),
    estimateLabel(totals),
  ].join('\n');
}

// Insert the exact published snapshot used in the accepted email, even if a
// product changes between provider acceptance and recording the enquiry.
export async function captureEnquiry(
  db: D1Database,
  reference: string,
  lines: RequestedLine[],
  appointment: string | null,
  studio: string | null,
) {
  await db
    .prepare(
      `INSERT INTO enquiries(reference,received,designs,appointment,studio_path,requested_lines)
     VALUES(?,?,?,?,?,?) ON CONFLICT(reference) DO NOTHING`,
    )
    .bind(
      reference,
      dubaiDay(),
      JSON.stringify(lines.map((line) => line.id)),
      appointment,
      studio,
      lines.length ? JSON.stringify(lines) : null,
    )
    .run();
}
