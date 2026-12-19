-- Add the 'category' conversion event (category landing-page views and
-- in-shop category/group filtering) by rebuilding conversion_counts with
-- the widened CHECK constraint. SQLite cannot alter a CHECK in place;
-- existing daily aggregates are copied across unchanged.
CREATE TABLE conversion_counts_new (
  day TEXT NOT NULL,
  event TEXT NOT NULL CHECK(event IN ('enquiry','newsletter','phone','email','whatsapp','category')),
  path TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, path)
);
INSERT INTO conversion_counts_new (day, event, path, count)
  SELECT day, event, path, count FROM conversion_counts;
DROP TABLE conversion_counts;
ALTER TABLE conversion_counts_new RENAME TO conversion_counts;
CREATE INDEX IF NOT EXISTS conversion_counts_day ON conversion_counts(day);
