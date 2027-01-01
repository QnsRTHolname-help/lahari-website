-- The one place the client's WhatsApp number is stored: country code then number, digits only.
-- PLACEHOLDER until the client confirms it. Links then open WhatsApp with no recipient chosen.
INSERT INTO settings (key, value) VALUES ('whatsapp_number', 'PLACEHOLDER');

-- Same launch check as before, now also listing unconfirmed settings.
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
  WHERE value = 'PLACEHOLDER';
