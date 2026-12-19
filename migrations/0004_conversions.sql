-- First-party conversion counter: daily aggregate counts only.
-- No cookies, IP addresses, user agents, referrers or form contents are
-- stored. The Worker also creates this table if missing
-- (src/lib/conversions.ts), so deploying before applying the migration
-- does not break counting; apply the migration to keep the ledger current.
CREATE TABLE IF NOT EXISTS conversion_counts (
  day TEXT NOT NULL,
  event TEXT NOT NULL CHECK(event IN ('enquiry','newsletter','phone','email','whatsapp')),
  path TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, path)
);
CREATE INDEX IF NOT EXISTS conversion_counts_day ON conversion_counts(day);
