-- Anonymous action totals only. Empty product IDs denote a general chat link.
CREATE TABLE IF NOT EXISTS shop_actions (
 day TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('save','card','detail','sticky','board','quote','floating','contact')),
 product TEXT NOT NULL,
 count INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(day,action,product)
);
