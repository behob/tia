CREATE TABLE design_demand(
 day TEXT NOT NULL, event TEXT NOT NULL CHECK(event IN ('landing','filter','article','view','intent','sent','whatsapp')),
 category TEXT NOT NULL, product TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(day,event,category,product)
);
CREATE TABLE enquiries(
 reference TEXT PRIMARY KEY, received TEXT NOT NULL, designs TEXT NOT NULL CHECK(json_valid(designs)),
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','confirmed','won','closed')),
 appointment TEXT, follow_up TEXT, revision INTEGER NOT NULL DEFAULT 0
);
CREATE TRIGGER enquiry_demand AFTER INSERT ON enquiries BEGIN
 INSERT INTO design_demand(day,event,category,product)
 SELECT substr(NEW.received,1,10),'sent',coalesce(p.category,'Unattributed'),coalesce(p.id,'')
 FROM (SELECT 1) LEFT JOIN shop_products p ON p.id=json_extract(NEW.designs,'$[0]') AND p.status='published'
 WHERE true ON CONFLICT(day,event,category,product) DO UPDATE SET count=count+1;
END;
