-- Keep existing form references, statuses and revision checks intact.
ALTER TABLE enquiries ADD COLUMN source TEXT NOT NULL DEFAULT 'form' CHECK(source IN ('form','whatsapp'));
ALTER TABLE enquiries ADD COLUMN quotation TEXT NOT NULL DEFAULT '' CHECK(quotation IN ('','sent','negotiating'));
ALTER TABLE enquiries ADD COLUMN value_fils INTEGER CHECK(value_fils IS NULL OR (typeof(value_fils)='integer' AND value_fils BETWEEN 0 AND 99999999999));
ALTER TABLE enquiries ADD COLUMN lost_reason TEXT NOT NULL DEFAULT '' CHECK(lost_reason IN ('','budget','timing','scope','unresponsive','other'));
CREATE INDEX enquiries_received_source ON enquiries(received,source);

-- A conversation entered by staff is never a form submission.
DROP TRIGGER enquiry_demand;
CREATE TRIGGER enquiry_demand AFTER INSERT ON enquiries WHEN NEW.source='form' BEGIN
 INSERT INTO design_demand(day,event,category,product)
 SELECT substr(NEW.received,1,10),'sent',coalesce(p.category,'Unattributed'),coalesce(p.id,'')
 FROM (SELECT 1) LEFT JOIN shop_products p ON p.id=json_extract(NEW.designs,'$[0]') AND p.status='published'
 WHERE true ON CONFLICT(day,event,category,product) DO UPDATE SET count=count+1;
END;
CREATE TRIGGER manual_enquiry AFTER INSERT ON enquiries WHEN NEW.source='whatsapp' BEGIN
 INSERT INTO studio_activity(action,subject) VALUES('WhatsApp enquiry added',NEW.reference);
END;
