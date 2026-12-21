import { dubaiDay, shiftDay } from '../conversions.ts';

const sources = ['card', 'detail', 'sticky', 'board', 'quote', 'floating', 'contact'];
export async function recordAction(db: D1Database, signal: string, id: string) {
  const action = signal === 'save' ? 'save' : signal.slice(5);
  if (signal !== 'save' && (!signal.startsWith('chat-') || !sources.includes(action))) return false;
  const day = dubaiDay();
  if (id === '*') {
    if (action !== 'floating' && action !== 'contact') return false;
    await db
      .prepare(
        "INSERT INTO shop_actions(day,action,product,count) VALUES (?,?,'',1) ON CONFLICT DO UPDATE SET count=count+1",
      )
      .bind(day, action)
      .run();
    return true;
  }
  if (!/^[a-z0-9-]{1,80}$/.test(id) || action === 'floating') return false;
  const queries = [
    db
      .prepare(
        `INSERT INTO shop_actions(day,action,product,count)
   SELECT ?,?,id,1 FROM shop_products WHERE id=? AND status='published'
   ON CONFLICT DO UPDATE SET count=count+1`,
      )
      .bind(day, action, id),
  ];
  if (action !== 'save')
    queries.push(
      db
        .prepare(
          `INSERT INTO design_demand(day,event,category,product)
 SELECT ?,'whatsapp',category,id FROM shop_products WHERE id=? AND status='published'
 ON CONFLICT DO UPDATE SET count=count+1`,
        )
        .bind(day, id),
    );
  const [recorded] = await db.batch(queries);
  return !!recorded.meta.changes;
}
export interface Metric {
  group?: 'exception' | 'staff';
  label: string;
  current: number;
  previous: number;
}
interface Ranked {
  id: string;
  name: string;
  views: number;
  saves: number;
  sent: number;
  chats: number;
}
export function reportingPeriods(day: string) {
  return [
    { key: 'current', label: 'Last 30', start: shiftDay(day, -29), end: day },
    { key: 'previous', label: 'Prior 30', start: shiftDay(day, -59), end: shiftDay(day, -30) },
  ] as const;
}
export async function salesReport(db: D1Database, day = dubaiDay()) {
  const [signals, designs, tracking] = await db.batch<Metric | Ranked | { label: string; first: string | null }>([
    db
      .prepare(
        `WITH activity AS (
 SELECT day,action AS label,count FROM shop_actions WHERE day>=date(?1,'-59 days')
 UNION ALL SELECT day,event,count FROM design_demand WHERE day>=date(?1,'-59 days') AND event IN ('view','sent','intent')
 UNION ALL SELECT day,event,count FROM conversion_counts WHERE day>=date(?1,'-59 days') AND event IN ('enquiry_start','enquiry_exit','whatsapp')
 ), leads AS (
 SELECT received AS day,'receipt' AS label,1 AS count FROM accepted_forms WHERE received>=date(?1,'-59 days')

 UNION ALL SELECT received,'missing',1 FROM accepted_forms a WHERE received>=date(?1,'-59 days')
   AND NOT EXISTS(SELECT 1 FROM enquiries e WHERE e.reference=a.reference AND e.source='form')
 UNION ALL SELECT received,'unmatched',1 FROM enquiries e WHERE source='form' AND received>=date(?1,'-59 days')
   AND NOT EXISTS(SELECT 1 FROM accepted_forms a WHERE a.reference=e.reference)
 UNION ALL SELECT received,'manual-' || source,1 FROM enquiries WHERE source IN ('whatsapp','crm') AND received>=date(?1,'-59 days')
 UNION ALL SELECT received,status,1 FROM enquiries WHERE source='form' AND received>=date(?1,'-59 days') AND status IN ('confirmed','won')
 ), totals AS (SELECT * FROM activity UNION ALL SELECT * FROM leads)
 SELECT label,sum(CASE WHEN day>=date(?1,'-29 days') THEN count ELSE 0 END) AS current,
 sum(CASE WHEN day<date(?1,'-29 days') THEN count ELSE 0 END) AS previous
 FROM totals WHERE day<=?1 GROUP BY label`,
      )
      .bind(day),
    db
      .prepare(
        `WITH stats AS (
 SELECT product,event,count FROM design_demand WHERE day BETWEEN date(?1,'-29 days') AND ?1 AND event IN ('view','sent','whatsapp')
 UNION ALL SELECT product,'save',count FROM shop_actions WHERE action='save' AND day BETWEEN date(?1,'-29 days') AND ?1
 )
 SELECT p.id,p.name,sum(iif(event='view',count,0)) views,sum(iif(event='save',count,0)) saves,
 sum(iif(event='sent',count,0)) sent,sum(iif(event='whatsapp',count,0)) chats
 FROM stats JOIN shop_products p ON product=p.id WHERE p.status='published' GROUP BY p.id,p.name ORDER BY p.name,p.id`,
      )
      .bind(day),
    db
      .prepare(
        `SELECT 'Form starts' label,min(day) first FROM conversion_counts WHERE event='enquiry_start' AND day<=?1
    UNION ALL SELECT 'Receipts',min(received) FROM accepted_forms WHERE received<=?1
    UNION ALL SELECT 'Form leads',min(received) FROM enquiries WHERE source='form' AND received<=?1
    UNION ALL SELECT 'WhatsApp clicks',min(day) FROM shop_actions WHERE action!='save' AND day<=?1`,
      )
      .bind(day),
  ]);
  const metrics = signals.results as Metric[];
  const total = (label: string, keys = [label]) => ({
    label,
    current: metrics.reduce((n, m) => n + (keys.includes(m.label) ? m.current : 0), 0),
    previous: metrics.reduce((n, m) => n + (keys.includes(m.label) ? m.previous : 0), 0),
  });
  const rows = designs.results as Ranked[];
  const top = (by: 'views' | 'sent' | 'saves', filter = (r: Ranked) => r[by] > 0) =>
    rows
      .filter(filter)
      .sort((a, b) => b[by] - a[by] || b.views - a.views)
      .slice(0, 5);
  return {
    periods: reportingPeriods(day),
    tracking: tracking.results as { label: string; first: string | null }[],
    summary: [
      total('Design views', ['view']),
      total('Saves', ['save']),
      total('Quote actions', ['intent']),
      total('WhatsApp clicks', sources),
      total('Form enquiries', ['sent']),
      total('Confirmed forms', ['confirmed']),
      total('Won forms', ['won']),
    ],
    reconciliation: [
      { ...total('Receipts missing a form lead', ['missing']), group: 'exception' as const },
      { ...total('Form leads without a receipt', ['unmatched']), group: 'exception' as const },
      total('Form starts', ['enquiry_start']),
      total('Exited before confirmation', ['enquiry_exit']),
      total('Acceptance receipts', ['receipt']),
      total('Site-wide WhatsApp clicks', ['whatsapp']),
      { ...total('WhatsApp leads logged by staff', ['manual-whatsapp']), group: 'staff' as const },
      { ...total('CRM leads logged by staff', ['manual-crm']), group: 'staff' as const },
    ],
    sources: sources.map((source) => total(source)),
    lists: [
      { title: 'Most enquiries', items: top('sent') },
      { title: 'Most saved', items: top('saves') },
      { title: 'Most viewed without a form enquiry', items: top('views', (r) => r.views > 0 && !r.sent) },
    ],
  };
}
