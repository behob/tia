ALTER TABLE studio_pages ADD COLUMN state TEXT NOT NULL DEFAULT 'published' CHECK(state IN ('draft','published','archived'));
ALTER TABLE studio_pages ADD COLUMN hub TEXT;
ALTER TABLE studio_pages ADD COLUMN position INTEGER NOT NULL DEFAULT 1 CHECK(position BETWEEN 1 AND 999);
CREATE INDEX studio_listing ON studio_pages(hub,state,position);
DROP TRIGGER studio_page_created;
DROP TRIGGER studio_page_edited;
CREATE TRIGGER studio_page_created AFTER INSERT ON studio_pages BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Page '||NEW.state,NEW.path);
END;
CREATE TRIGGER studio_page_edited AFTER UPDATE ON studio_pages BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Page '||NEW.state,NEW.path);
END;
