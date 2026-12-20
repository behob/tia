CREATE TABLE studio_quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL REFERENCES enquiries(reference),
  version INTEGER NOT NULL CHECK(version>0),
  issued TEXT NOT NULL,
  expires TEXT NOT NULL CHECK(expires>=issued),
  follow_up TEXT,
  items TEXT NOT NULL CHECK(json_valid(items)),
  discount INTEGER NOT NULL CHECK(discount>=0),
  total INTEGER NOT NULL CHECK(total BETWEEN 0 AND 99999999999),
  UNIQUE(reference,version)
);
CREATE TRIGGER studio_quote_saved AFTER INSERT ON studio_quotes BEGIN
 UPDATE enquiries SET value_fils=NEW.total,follow_up=NEW.follow_up,revision=revision+1 WHERE reference=NEW.reference;
 INSERT INTO studio_activity(action,subject) VALUES('Quotation revision '||NEW.version, NEW.reference);
END;
