-- Existing slugs stay in Astro. Only editor overrides live here.
CREATE TABLE studio_pages(
 path TEXT PRIMARY KEY,
 content TEXT NOT NULL CHECK(json_valid(content)),
 revision INTEGER NOT NULL CHECK(revision>0),
 updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE studio_images(
 path TEXT NOT NULL REFERENCES studio_pages(path) ON DELETE CASCADE,
 field TEXT NOT NULL,
 id TEXT NOT NULL UNIQUE,
 photo BLOB NOT NULL CHECK(length(photo)<=800000),
 width INTEGER NOT NULL,
 height INTEGER NOT NULL,
 PRIMARY KEY(path,field)
);
CREATE TRIGGER studio_page_created AFTER INSERT ON studio_pages BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Page published',NEW.path);
END;
CREATE TRIGGER studio_page_edited AFTER UPDATE ON studio_pages BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Page updated',NEW.path);
END;
