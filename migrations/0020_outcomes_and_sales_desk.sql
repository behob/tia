CREATE TABLE IF NOT EXISTS entry_counts (
  day TEXT NOT NULL,
  page TEXT NOT NULL,
  signal TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY(day, page, signal)
);

CREATE TABLE IF NOT EXISTS accepted_quotes (
  reference TEXT PRIMARY KEY REFERENCES enquiries(reference) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lead_plan (
  reference TEXT PRIMARY KEY REFERENCES enquiries(reference) ON DELETE CASCADE,
  owner TEXT NOT NULL DEFAULT '',
  closing TEXT,
  probability INTEGER CHECK(probability BETWEEN 0 AND 100),
  review TEXT
);

CREATE TABLE IF NOT EXISTS lead_history (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL REFERENCES enquiries(reference) ON DELETE CASCADE,
  occurred TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS history_by_lead ON lead_history(reference, id);

CREATE TRIGGER IF NOT EXISTS lead_stage_history AFTER UPDATE OF status ON enquiries
WHEN OLD.status != NEW.status BEGIN
  INSERT INTO lead_history(reference, event) VALUES(NEW.reference, OLD.status || ' to ' || NEW.status);
END;

CREATE TRIGGER IF NOT EXISTS lead_quote_history AFTER INSERT ON studio_quotes BEGIN
  INSERT INTO lead_history(reference, event) VALUES(NEW.reference, 'Estimate saved, revision ' || NEW.version);
END;
