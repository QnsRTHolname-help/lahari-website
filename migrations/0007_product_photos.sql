-- Extra gallery photos. products.photo stays the main one, shown on cards and first in the gallery.
CREATE TABLE product_photos (
  product_id INTEGER NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  photo TEXT NOT NULL CHECK (photo <> '' AND photo NOT GLOB '*[^a-z0-9-]*'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, photo)
) STRICT;

-- Sample galleries: a close-up cut from each starter photo.
INSERT INTO product_photos (product_id, photo, sort_order)
SELECT id, photo || '-detail', 1 FROM products WHERE photo LIKE 'stock-%';

-- Words on the furniture landing page. Draft wording until the client approves it.
INSERT INTO settings (key, value) VALUES
  ('furniture_title', 'Furniture for every room'),
  ('furniture_text', 'Choose a category to see the pieces.');
