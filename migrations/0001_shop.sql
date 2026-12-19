CREATE TABLE shop_catalogue (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL,
  content TEXT NOT NULL
);
CREATE TABLE shop_images (
  id TEXT PRIMARY KEY,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  uploaded INTEGER NOT NULL,
  bytes BLOB NOT NULL
);
