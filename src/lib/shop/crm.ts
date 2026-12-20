import { dubaiDay } from '../conversions';
import { statuses } from './pipeline';
import { webpDimensions } from './store';

export interface Card {
  reference: string;
  received: string;
  studio_path: string | null;
  expires: string | null;
  source: string;
  status: string;
  revision: number;
  name: string | null;
  phone: string | null;
  location: string | null;
  brief: string | null;
  design: string;
  cover: string | null;
  title: string | null;
  designs: string;
  photos: string;
}

export async function board(db: D1Database) {
  return (
    await db
      .prepare(
        `SELECT e.reference,e.received,e.studio_path,(SELECT expires FROM studio_quotes WHERE reference=e.reference ORDER BY version DESC LIMIT 1) expires,e.source,e.status,e.revision,e.designs,
 c.name,c.phone,c.location,c.brief,coalesce(c.design,'') design,
 p.name title,json_extract(p.details,'$.images[0]') cover,
 (SELECT json_group_array(id) FROM crm_photos WHERE reference=e.reference) photos
 FROM enquiries e LEFT JOIN crm_details c USING(reference)
 LEFT JOIN shop_products p ON p.id=coalesce(nullif(c.design,''),json_extract(e.designs,'$[0]')) AND p.status='published'
 ORDER BY e.received DESC,e.rowid DESC`,
      )
      .all<Card>()
  ).results;
}

export async function saveCard(db: D1Database, data: FormData) {
  const field = (key: string) => (typeof data.get(key) === 'string' ? String(data.get(key)).trim() : '');
  const reference = field('reference'),
    status = field('status'),
    revision = Number(field('revision'));
  const action = field('action');
  if (
    !/^[a-z0-9-]{1,80}$/.test(reference) ||
    !statuses.includes(status) ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    !['create', 'edit', 'move', 'clear'].includes(action)
  )
    return 400;
  const name = field('name'),
    phone = field('phone'),
    location = field('location'),
    brief = field('brief');
  const design = field('design').replace(/^tia-/i, '').toLowerCase();
  const details = action === 'create' || action === 'edit';
  const keep = data.getAll('keep'),
    files = data.getAll('photo');
  const photos: ArrayBuffer[] = [];
  if (details) {
    if (
      !name ||
      name.length > 100 ||
      !/^\+?[\d ().-]{6,32}$/.test(phone) ||
      phone.replace(/\D/g, '').length < 6 ||
      location.length > 180 ||
      brief.length > 2000 ||
      !/^[a-z0-9-]{0,80}$/.test(design) ||
      files.length + keep.length > 4 ||
      keep.some((id) => typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id))
    )
      return 400;
    if (
      design &&
      !(await db.prepare("SELECT 1 FROM shop_products WHERE id=? AND status='published'").bind(design).first())
    )
      return 422;
    for (const file of files) {
      if (typeof file === 'string' || file.size > 300000 || file.type !== 'image/webp') return 400;
      const bytes = await file.arrayBuffer();
      try {
        webpDimensions(bytes);
      } catch {
        return 400;
      }
      photos.push(bytes);
    }
  }
  // Scope all dependent statements to this successful revision inside the D1 transaction.
  const token = crypto.randomUUID();
  const gate = 'SELECT reference FROM enquiries WHERE reference=? AND crm_write=?';
  const batch = [];
  if (action === 'create') {
    if (!/^[a-f0-9-]{36}$/.test(reference)) return 400;
    batch.push(
      db
        .prepare(
          `INSERT INTO enquiries(reference,received,designs,status,source,crm_write)
 VALUES(?,?,'[]',?,'crm',?) ON CONFLICT(reference) DO NOTHING`,
        )
        .bind(reference, dubaiDay(), status, token),
    );
  } else {
    batch.push(
      db
        .prepare(
          `UPDATE enquiries SET status=?1,lost_reason=CASE WHEN ?1='closed' THEN lost_reason ELSE '' END,
 revision=revision+1,crm_write=?2 WHERE reference=?3 AND revision=?4`,
        )
        .bind(status, token, reference, revision),
    );
  }
  if (action === 'clear')
    batch.push(db.prepare(`DELETE FROM crm_details WHERE reference IN (${gate})`).bind(reference, token));
  if (details) {
    batch.push(
      db
        .prepare(
          `INSERT INTO crm_details(name,phone,location,brief,design,reference)
 SELECT ?,?,?,?,?,reference FROM enquiries WHERE reference=? AND crm_write=?
 ON CONFLICT(reference) DO UPDATE SET name=excluded.name,phone=excluded.phone,location=excluded.location,
 brief=excluded.brief,design=excluded.design`,
        )
        .bind(name, phone, location, brief, design, reference, token),
    );
    batch.push(
      db
        .prepare(`DELETE FROM crm_photos WHERE reference IN (${gate}) AND id NOT IN (SELECT value FROM json_each(?))`)
        .bind(reference, token, JSON.stringify(keep)),
    );
    for (const photo of photos)
      batch.push(
        db
          .prepare(
            `INSERT INTO crm_photos(id,photo,reference)
 SELECT ?,?,reference FROM enquiries WHERE reference=? AND crm_write=?`,
          )
          .bind(crypto.randomUUID(), photo, reference, token),
      );
  }
  return (await db.batch(batch))[0].meta.changes ? 200 : 409;
}
