export const receiptLimit = 25;
export const receiptPattern = '[a-fA-F0-9]{8}-(?:[a-fA-F0-9]{4}-){3}[a-fA-F0-9]{12}';
const fullReference = new RegExp('^' + receiptPattern + '$');

export async function receiptView(db: D1Database, page: number, lookup: string | null) {
  if (lookup === null) {
    const { results } = await unmatchedReceipts(db, page);
    return { state: 'list', results } as const;
  }
  const reference = lookup.trim().toLowerCase();
  if (!fullReference.test(reference)) return { state: 'invalid', results: [] } as const;
  const receipt = await db
    .prepare(
      `SELECT a.reference, a.received, e.source
      FROM accepted_forms a LEFT JOIN enquiries e ON e.reference = a.reference
      WHERE a.reference = ?`,
    )
    .bind(reference)
    .first<{ reference: string; received: string; source: string | null }>();
  if (!receipt) return { state: 'absent', reference, results: [] } as const;
  if (receipt.source !== null) return { state: 'existing', reference, source: receipt.source, results: [] } as const;
  return { state: 'recoverable', reference, results: [receipt] } as const;
}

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
