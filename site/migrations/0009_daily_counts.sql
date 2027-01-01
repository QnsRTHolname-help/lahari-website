-- Visitor statistics as daily totals only. Nothing here can point to a person.
-- "item" is a page path for page_view, a product id for product_view and add_to_cart, otherwise empty.
CREATE TABLE daily_counts (
  day TEXT NOT NULL CHECK (day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'), -- date in India
  event TEXT NOT NULL CHECK (event IN ('visit', 'page_view', 'product_view', 'add_to_cart', 'whatsapp_click')),
  item TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, item)
) STRICT, WITHOUT ROWID;
