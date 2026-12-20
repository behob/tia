-- Widen the source constraint while preserving existing records and their ordering.
CREATE TABLE enquiries_next(
 reference TEXT PRIMARY KEY, received TEXT NOT NULL, designs TEXT NOT NULL CHECK(json_valid(designs)),
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','confirmed','won','closed')),
 appointment TEXT, follow_up TEXT, revision INTEGER NOT NULL DEFAULT 0,
 source TEXT NOT NULL DEFAULT 'form' CHECK(source IN ('form','whatsapp','crm')),
 quotation TEXT NOT NULL DEFAULT '' CHECK(quotation IN ('','sent','negotiating')),
 value_fils INTEGER CHECK(value_fils IS NULL OR (typeof(value_fils)='integer' AND value_fils BETWEEN 0 AND 99999999999)),
 lost_reason TEXT NOT NULL DEFAULT '' CHECK(lost_reason IN ('','budget','timing','scope','unresponsive','other')),
 crm_write TEXT
);
INSERT INTO enquiries_next SELECT *,NULL FROM enquiries ORDER BY rowid;
DROP TABLE enquiries;
ALTER TABLE enquiries_next RENAME TO enquiries;
CREATE INDEX enquiries_received_source ON enquiries(received,source);
CREATE TRIGGER enquiry_demand AFTER INSERT ON enquiries WHEN NEW.source='form' BEGIN
 INSERT INTO design_demand(day,event,category,product)
 SELECT substr(NEW.received,1,10),'sent',coalesce(p.category,'Unattributed'),coalesce(p.id,'')
 FROM (SELECT 1) LEFT JOIN shop_products p ON p.id=json_extract(NEW.designs,'$[0]') AND p.status='published'
 WHERE true ON CONFLICT(day,event,category,product) DO UPDATE SET count=count+1;
END;
CREATE TRIGGER manual_enquiry AFTER INSERT ON enquiries WHEN NEW.source='whatsapp' BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('WhatsApp enquiry added',NEW.reference);
END;
CREATE TRIGGER lead_status AFTER UPDATE ON enquiries BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('Enquiry '||NEW.status,NEW.reference);
END;
CREATE TRIGGER crm_add AFTER INSERT ON enquiries WHEN NEW.source='crm' BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('CRM enquiry added',NEW.reference);
END;

CREATE TABLE crm_details(
 reference TEXT PRIMARY KEY REFERENCES enquiries(reference) ON DELETE CASCADE,
 name TEXT NOT NULL, phone TEXT NOT NULL, location TEXT NOT NULL, brief TEXT NOT NULL, design TEXT NOT NULL
);
CREATE TABLE crm_photos(
 id TEXT PRIMARY KEY, reference TEXT NOT NULL REFERENCES crm_details(reference) ON DELETE CASCADE,
 photo BLOB NOT NULL CHECK(length(photo)<=300000)
);
CREATE INDEX crm_by_enquiry ON crm_photos(reference);
