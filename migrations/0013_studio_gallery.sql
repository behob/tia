-- Separate public studio media from CRM photos. Pending files have no public URL.
CREATE TABLE studio_gallery (
 id TEXT PRIMARY KEY,
 path TEXT NOT NULL,
 photo BLOB NOT NULL CHECK(length(photo) BETWEEN 30 AND 800000),
 thumbnail BLOB NOT NULL CHECK(length(thumbnail) BETWEEN 30 AND 160000),
 width INTEGER NOT NULL,
 height INTEGER NOT NULL,
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1)),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX studio_gallery_page ON studio_gallery(path,published);
CREATE INDEX studio_gallery_pending ON studio_gallery(created) WHERE published=0;
