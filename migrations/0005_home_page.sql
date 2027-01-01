-- Home page text and photos. A "*_photo" value is a photo key, as in the content tables.
INSERT INTO settings (key, value) VALUES
  ('hero_photo', 'stock-service-home'),
  ('hero_alt', 'A finished living room'),
  ('interior_title', 'Interiors'),
  ('furniture_title', 'Furniture'),
  ('story_title', 'Rooms and furniture, made into one home'),
  ('story_line_1', 'Start with the room: walls, floor and light.'),
  ('story_line_2', 'Bring in the furniture.'),
  ('story_line_3', 'Together they become one home.'),
  ('story_photo', 'stock-living-hall'),
  ('story_alt', 'A living room with its furniture in place');

-- The launch check also has to catch starter photos named in settings.
DROP VIEW placeholders;
CREATE VIEW placeholders AS
SELECT 'categories' AS table_name, id, name AS label FROM categories
  WHERE is_placeholder = 1 OR photo LIKE 'stock-%'
UNION ALL
SELECT 'projects', id, title FROM projects
  WHERE is_placeholder = 1
    OR EXISTS (SELECT 1 FROM project_photos WHERE project_id = projects.id AND photo LIKE 'stock-%')
UNION ALL
SELECT 'products', id, tag FROM products
  WHERE is_placeholder = 1 OR photo LIKE 'stock-%'
UNION ALL
SELECT 'services', id, name FROM services
  WHERE is_placeholder = 1 OR photo LIKE 'stock-%'
UNION ALL
SELECT 'settings', rowid, key FROM settings
  WHERE key LIKE '%_photo' AND value LIKE 'stock-%';
