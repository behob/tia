-- Retain the legacy snapshot for rollback. Only the new tables receive edits.
CREATE TABLE shop_state (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  revision INTEGER NOT NULL,
  token TEXT NOT NULL
);
CREATE TABLE shop_categories (
  name TEXT PRIMARY KEY,
  position INTEGER NOT NULL UNIQUE
);
CREATE UNIQUE INDEX shop_category_names ON shop_categories(name COLLATE NOCASE);
CREATE TABLE shop_products (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL REFERENCES shop_categories(name) ON UPDATE CASCADE,
  position INTEGER NOT NULL UNIQUE,
  details TEXT NOT NULL CHECK(json_valid(details)),
  name TEXT GENERATED ALWAYS AS (json_extract(details,'$.name')) STORED NOT NULL,
  status TEXT GENERATED ALWAYS AS (json_extract(details,'$.status')) STORED NOT NULL CHECK(status IN ('published','draft')),
  design_group TEXT GENERATED ALWAYS AS (json_extract(details,'$.group')) STORED,
  price REAL GENERATED ALWAYS AS (json_extract(details,'$.price')) STORED,
  CHECK(json_extract(details,'$.id')=id)
);
CREATE UNIQUE INDEX shop_product_names ON shop_products(name COLLATE NOCASE);
CREATE INDEX shop_status_position ON shop_products(status,position);
CREATE INDEX shop_category_status ON shop_products(category,status,position);
CREATE TABLE shop_media (
  src TEXT PRIMARY KEY,
  object_key TEXT UNIQUE,
  width INTEGER,
  height INTEGER,
  position INTEGER NOT NULL UNIQUE
);
CREATE TABLE shop_product_images (
  product_id TEXT NOT NULL REFERENCES shop_products(id) ON DELETE CASCADE,
  src TEXT NOT NULL REFERENCES shop_media(src) ON DELETE RESTRICT,
  position INTEGER NOT NULL,
  PRIMARY KEY(product_id,position),
  UNIQUE(product_id,src)
);
CREATE INDEX shop_image_usage ON shop_product_images(src);
CREATE TABLE shop_pending_deletes (object_key TEXT PRIMARY KEY);
CREATE TRIGGER shop_image_cleanup AFTER DELETE ON shop_media
WHEN OLD.object_key IS NOT NULL BEGIN
  INSERT INTO shop_pending_deletes VALUES(OLD.object_key);
END;
CREATE TRIGGER shop_insert_images AFTER INSERT ON shop_products BEGIN
  INSERT INTO shop_product_images SELECT NEW.id,value,key FROM json_each(NEW.details,'$.images');
END;
CREATE TRIGGER shop_update_images AFTER UPDATE OF details ON shop_products BEGIN
  DELETE FROM shop_product_images WHERE product_id=NEW.id;
  INSERT INTO shop_product_images SELECT NEW.id,value,key FROM json_each(NEW.details,'$.images');
END;

