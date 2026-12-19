CREATE TABLE shop_landings(
 id INTEGER PRIMARY KEY,
 category TEXT NOT NULL REFERENCES shop_categories(name) ON UPDATE CASCADE ON DELETE CASCADE,
 collection TEXT NOT NULL DEFAULT '',
 path TEXT NOT NULL UNIQUE,
 aliases TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(aliases)),
 title TEXT NOT NULL DEFAULT '',
 description TEXT NOT NULL DEFAULT '',
 UNIQUE(category,collection)
);
