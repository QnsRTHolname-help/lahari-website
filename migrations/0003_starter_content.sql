-- Invented starter content. Every row is a placeholder until the client's own replaces it.

INSERT INTO categories (id, kind, slug, name, photo, sort_order, is_placeholder) VALUES
  (1, 'interior', 'kitchen', 'Kitchen', 'stock-kitchen', 1, 1),
  (2, 'interior', 'bedroom', 'Bedroom', 'stock-bedroom', 2, 1),
  (3, 'interior', 'living-hall', 'Living Hall', 'stock-living-hall', 3, 1),
  (4, 'interior', 'worship-area', 'Worship Area', 'stock-worship-area', 4, 1),
  (5, 'interior', 'dining-area', 'Dining Area', 'stock-dining-area', 5, 1),
  (6, 'interior', 'home-office', 'Home Office', 'stock-home-office', 6, 1),
  (7, 'furniture', 'sofas', 'Sofas', 'stock-sofa-green', 1, 1),
  (8, 'furniture', 'beds', 'Beds', 'stock-bed-oak', 2, 1),
  (9, 'furniture', 'dining-tables', 'Dining Tables', 'stock-table-solid-wood', 3, 1),
  (10, 'furniture', 'chairs', 'Chairs', 'stock-chair-wood', 4, 1);

INSERT INTO projects (id, category_id, title, description, is_placeholder) VALUES
  (1, 1, 'Grey modular kitchen', 'Handle-less grey cabinets, a marble-look backsplash and lights under the wall units.', 1),
  (2, 2, 'Calm master bedroom', 'A wood-panelled headboard wall, grey bedding and a reading chair.', 1),
  (3, 3, 'Light living hall', 'Cream seating, a round coffee table and woven mirrors.', 1),
  (4, 4, 'Home worship shelf', 'A wooden altar with a red cloth for idols, lamps and offerings.', 1),
  (5, 5, 'Family dining room', 'A long wooden table with dark chairs, hanging lamps and curtains.', 1),
  (6, 6, 'Study by the window', 'A desk facing the window, with drawers and a day bed.', 1);

INSERT INTO project_photos (project_id, photo) VALUES
  (1, 'stock-kitchen'),
  (2, 'stock-bedroom'),
  (3, 'stock-living-hall'),
  (4, 'stock-worship-area'),
  (5, 'stock-dining-area'),
  (6, 'stock-home-office');

INSERT INTO products (category_id, name, tag, description, price, photo, sort_order, is_placeholder) VALUES
  (7, 'Green velvet sofa', 'SOFA-001', 'Three-seat sofa in deep green velvet on wooden legs.', 42000, 'stock-sofa-green', 1, 1),
  (7, 'Grey fabric sofa', 'SOFA-002', 'Three-seat sofa with loose cushions and a wooden base.', 36500, 'stock-sofa-grey', 2, 1),
  (8, 'Oak double bed', 'BED-001', 'Low double bed with a light wood frame and headboard.', 34000, 'stock-bed-oak', 1, 1),
  (8, 'Walnut finish bed', 'BED-002', 'Slim dark wood bed on fine metal legs.', 39500, 'stock-bed-walnut', 2, 1),
  (9, 'Solid wood dining set', 'DINE-001', 'Rectangular wooden table with high-back chairs.', 48000, 'stock-table-solid-wood', 1, 1),
  (9, 'Live edge dining table', 'DINE-002', 'A long table that keeps the natural edge of the wood. Price is for the table only.', 55000, 'stock-table-live-edge', 2, 1),
  (10, 'Wooden side chair', 'CHAIR-001', 'Light wood chair with a curved back.', 4500, 'stock-chair-wood', 1, 1),
  (10, 'Blue armchair', 'CHAIR-002', 'Cushioned armchair in pale blue fabric on wooden legs.', 14500, 'stock-armchair', 2, 1);

INSERT INTO services (name, description, photo, sort_order, is_placeholder) VALUES
  ('Home interiors', 'Planning and finishing for one room or the whole home.', 'stock-service-home', 1, 1),
  ('Modular kitchens', 'Cabinets, counters and storage measured to fit your kitchen.', 'stock-service-kitchen', 2, 1),
  ('Custom furniture', 'Furniture made to your size, wood and finish.', 'stock-service-carpentry', 3, 1);
