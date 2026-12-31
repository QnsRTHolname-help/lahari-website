-- Words shown in the shell. Invented, so they count as placeholders until the client agrees them.
ALTER TABLE settings ADD COLUMN is_placeholder INTEGER NOT NULL DEFAULT 0 CHECK (is_placeholder IN (0, 1));

INSERT INTO settings (key, value, is_placeholder) VALUES
  ('tagline', 'Rooms and furniture, made to fit together', 1),
  ('intro', 'We plan your interior and build the furniture for it.', 1);

DROP VIEW placeholders;

-- Launch check: this must return no rows.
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
  WHERE is_placeholder = 1 OR value = 'PLACEHOLDER';
