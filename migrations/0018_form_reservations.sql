-- No visitor details. Never expire an ambiguous send into an automatic retry.
CREATE TABLE form_reservations (
  reference TEXT PRIMARY KEY NOT NULL,
  started INTEGER NOT NULL DEFAULT (unixepoch()),
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','uncertain'))
);

-- A durable receipt replaces the temporary guard in the same transaction.
CREATE TRIGGER form_receipt_saved AFTER INSERT ON accepted_forms BEGIN
  DELETE FROM form_reservations WHERE reference = NEW.reference;
END;
