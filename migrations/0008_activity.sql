-- Transactional history. Never record request bodies, visitor contact details or secret values.
CREATE TABLE studio_activity(
 id INTEGER PRIMARY KEY, occurred TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 action TEXT NOT NULL, subject TEXT NOT NULL
);
CREATE TRIGGER catalogue_edits AFTER UPDATE OF revision ON shop_state BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Catalogue saved','Revision '||NEW.revision);
END;
CREATE TRIGGER product_edits AFTER UPDATE OF details ON shop_products BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Design '||NEW.status,NEW.id);
END;
CREATE TRIGGER product_add AFTER INSERT ON shop_products WHEN NEW.position<0 BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Created '||NEW.status,NEW.id);
END;
CREATE TRIGGER draft_discard AFTER DELETE ON shop_products BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Discarded draft',OLD.id);
END;
CREATE TRIGGER blog_create AFTER INSERT ON blog_posts BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Article created',NEW.slug);
END;
CREATE TRIGGER blog_edits AFTER UPDATE ON blog_posts BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Article '||NEW.status,NEW.slug);
END;
CREATE TRIGGER new_photo AFTER INSERT ON blog_media BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Blog image added',NEW.object_key);
END;
CREATE TRIGGER shop_photo AFTER INSERT ON shop_media WHEN NEW.object_key IS NOT NULL BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Product image added',NEW.object_key);
END;
CREATE TRIGGER remove_photo AFTER DELETE ON shop_media WHEN OLD.object_key IS NOT NULL BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Product image removed',OLD.object_key);
END;
CREATE TRIGGER landing_edits AFTER UPDATE ON shop_landings BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Collection updated',NEW.path);
END;
CREATE TRIGGER lead_status AFTER UPDATE ON enquiries BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Enquiry '||NEW.status,NEW.reference);
END;
