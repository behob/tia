ALTER TABLE enquiries ADD COLUMN studio_path TEXT;
CREATE TABLE accepted_forms(reference TEXT PRIMARY KEY, received TEXT NOT NULL);
CREATE TABLE conversion_counts_new (
  day TEXT NOT NULL,
  event TEXT NOT NULL CHECK(event IN ('enquiry_start','enquiry_exit','enquiry','newsletter','phone','email','whatsapp','category')),
  path TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, path)
);
INSERT INTO conversion_counts_new (day, event, path, count)
  SELECT day, event, path, count FROM conversion_counts;
DROP TABLE conversion_counts;
ALTER TABLE conversion_counts_new RENAME TO conversion_counts;
CREATE INDEX IF NOT EXISTS conversion_counts_day ON conversion_counts(day);
