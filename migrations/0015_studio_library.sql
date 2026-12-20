ALTER TABLE studio_pages ADD COLUMN previous_text TEXT;
ALTER TABLE studio_gallery ADD COLUMN filename TEXT NOT NULL DEFAULT '';
ALTER TABLE studio_images ADD COLUMN filename TEXT NOT NULL DEFAULT '';

-- Keep removed photos available privately without duplicating active blobs.
CREATE TABLE studio_unused(id TEXT PRIMARY KEY,photo BLOB NOT NULL,width INTEGER NOT NULL,height INTEGER NOT NULL,filename TEXT NOT NULL);
CREATE TRIGGER studio_keep_fixed AFTER DELETE ON studio_images BEGIN
 INSERT INTO studio_unused VALUES(OLD.id,OLD.photo,OLD.width,OLD.height,OLD.filename);
END;
CREATE TRIGGER studio_replace_fixed AFTER UPDATE OF id ON studio_images WHEN OLD.id<>NEW.id BEGIN
 INSERT INTO studio_unused VALUES(OLD.id,OLD.photo,OLD.width,OLD.height,OLD.filename);
END;
CREATE TRIGGER studio_keep_gallery AFTER DELETE ON studio_gallery WHEN OLD.published=1 BEGIN
 INSERT INTO studio_unused VALUES(OLD.id,OLD.photo,OLD.width,OLD.height,OLD.filename);
END;
CREATE VIEW studio_files AS
 SELECT id,photo,width,height,filename FROM studio_images
 UNION ALL SELECT id,photo,width,height,filename FROM studio_gallery WHERE published=1
 UNION ALL SELECT id,photo,width,height,filename FROM studio_unused;
CREATE VIEW studio_usage AS
 SELECT p.path,p.state,substr(f.value,instr(f.value,'=')+1,36) AS id,
 json_extract(p.content,'$.'||replace(f.key,'Image','Alt')) AS description,
 CASE WHEN f.value LIKE '/api/studio-image?asset=%' THEN 'asset' ELSE 'id' END AS kind
 FROM studio_pages p,json_each(p.content) f WHERE f.key LIKE '%Image' AND f.value LIKE '/api/studio-image?%'
 UNION ALL
 SELECT p.path,p.state,json_extract(g.value,'$.id'),json_extract(g.value,'$.alt'),'gallery'
 FROM studio_pages p,json_each(json_extract(p.content,'$.gallery')) g;
