import { recordAction } from './sales';
import { dubaiDay } from '../conversions';
import { landings, pathFor } from './landings';
import { categoryUrl } from './taxonomy';

export async function recordDemand(db: D1Database, event: string, value: string) {
  const day = dubaiDay();
  if (event === 'save' || event.startsWith('chat-')) return recordAction(db, event, value);
  if (event === 'landing' || event === 'filter') {
    const { results } = await db
      .prepare("SELECT DISTINCT category,design_group FROM shop_products WHERE status='published'")
      .all<{ category: string; design_group: string | null }>();
    const saved = await landings(db);
    const row = results.find((r) =>
      [
        pathFor(saved, r.category),
        pathFor(saved, r.category, r.design_group),
        categoryUrl(r.category),
        categoryUrl(r.category, r.design_group),
      ].includes(value + '/'),
    );
    if (!row) return false;
    await db
      .prepare(
        'INSERT INTO design_demand(day,event,category,product) VALUES (?,?,?,?) ON CONFLICT DO UPDATE SET count=count+1',
      )
      .bind(day, event, row.category, '')
      .run();
    return true;
  }
  if (!['view', 'intent', 'article', 'whatsapp'].includes(event)) return false;
  const result = await db
    .prepare(
      "INSERT INTO design_demand(day,event,category,product) SELECT ?,?,category,id FROM shop_products WHERE id=? AND status='published' ON CONFLICT DO UPDATE SET count=count+1",
    )
    .bind(day, event, value)
    .run();
  return !!result.meta.changes;
}

export async function captureEnquiry(
  db: D1Database,
  reference: string,
  ids: string[],
  appointment: string | null,
  studio: string | null = null,
) {
  const day = dubaiDay();
  // Store only confirmed, published design IDs. The first design receives credit once per successful submission.
  await db
    .prepare(
      `INSERT INTO enquiries(reference,received,designs,appointment,studio_path)
 VALUES(?,?,(SELECT json_group_array(id) FROM (
 SELECT p.id FROM json_each(?) j JOIN shop_products p ON p.id=j.value WHERE p.status='published' ORDER BY j.key LIMIT 12)),?,?)
 ON CONFLICT(reference) DO NOTHING`,
    )
    .bind(reference, day, JSON.stringify([...new Set(ids)]), appointment, studio)
    .run();
}

interface Demand {
  label: string;
  landing: number;
  filter: number;
  view: number;
  intent: number;
  sent: number;
  article: number;
  whatsapp: number;
}
export async function demandReport(db: D1Database, days: number, products = false, daily = false) {
  const dimension = daily ? 'day' : products ? 'product' : 'category';
  return (
    await db
      .prepare(
        `SELECT ${dimension} AS label,
 ${['landing', 'filter', 'view', 'intent', 'sent', 'article', 'whatsapp'].map((e) => "SUM(CASE WHEN event='" + e + "' THEN count ELSE 0 END) AS " + e).join(',')}
 FROM design_demand WHERE day>=date(?,?) AND ${dimension}<>'' GROUP BY ${dimension}
 ORDER BY ${daily ? 'day DESC' : 'sent DESC,view DESC,landing DESC,label'} LIMIT 50`,
      )
      .bind(dubaiDay(), '-' + (days - 1) + ' days')
      .all<Demand>()
  ).results;
}
