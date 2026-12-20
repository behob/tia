export type Reservation = 'reserved' | 'accepted' | 'pending' | 'uncertain';

const accepted = `EXISTS (SELECT 1 FROM accepted_forms WHERE reference = ?1)
  OR EXISTS (SELECT 1 FROM enquiries WHERE reference = ?1 AND source = 'form')`;

export async function reserveForm(db: D1Database, reference: string): Promise<Reservation> {
  // The existence checks and uniqueness constraint are part of one write on the primary.
  try {
    const result = await db
      .prepare(
        `INSERT INTO form_reservations(reference)
        SELECT ?1 WHERE NOT (${accepted}) ON CONFLICT(reference) DO NOTHING`,
      )
      .bind(reference)
      .run();
    if (result.meta.changes === 1) return 'reserved';
  } catch {
    // Retain the previous receipt check during a partial outage or a rolling migration.
    if (await db.prepare(`SELECT 1 WHERE ${accepted}`).bind(reference).first()) return 'accepted';
    if (await db.prepare('SELECT 1 FROM form_reservations WHERE reference = ?').bind(reference).first())
      return 'uncertain';
    throw new Error('Reservation unavailable');
  }

  // Once the write loses, even a failed status read must never permit another send.
  try {
    const row = await db
      .prepare(
        `SELECT CASE
        WHEN ${accepted} THEN 'accepted'
        WHEN EXISTS (SELECT 1 FROM form_reservations WHERE reference = ?1
          AND state = 'pending' AND started > unixepoch() - 15) THEN 'pending'
        ELSE 'uncertain' END AS status`,
      )
      .bind(reference)
      .first<{ status: Reservation }>();
    return row?.status ?? 'uncertain';
  } catch {
    return 'uncertain';
  }
}

export async function markUncertain(db: D1Database, reference: string) {
  await db.prepare("UPDATE form_reservations SET state = 'uncertain' WHERE reference = ?").bind(reference).run();
}
