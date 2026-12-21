export const receiptLimit = 25;

export async function unmatchedReceipts(db: D1Database, page: number) {
  return db
    .prepare(
      'SELECT reference,received FROM accepted_forms a WHERE NOT EXISTS (SELECT 1 FROM enquiries e WHERE e.reference=a.reference) ORDER BY received DESC,reference DESC LIMIT ? OFFSET ?',
    )
    .bind(receiptLimit + 1, receiptLimit * (page - 1))
    .all<{ reference: string; received: string }>();
}

// Allow a minute for in-flight delivery and receipt writes to finish.
export async function unresolvedSends(db: D1Database) {
  return db
    .prepare(
      "SELECT reference,started FROM form_reservations r WHERE (state='uncertain' OR started <= unixepoch()-60) AND NOT EXISTS (SELECT 1 FROM accepted_forms a WHERE a.reference=r.reference) AND NOT EXISTS (SELECT 1 FROM enquiries e WHERE e.reference=r.reference AND e.source='form') ORDER BY started,reference",
    )
    .all<{ reference: string; started: number }>();
}
