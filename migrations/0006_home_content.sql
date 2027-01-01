-- Home page words and photos. Draft wording until the client approves it.
INSERT INTO settings (key, value) VALUES
  ('home_hero_photo', 'stock-service-home'),
  ('home_hero_title', 'One home, made together'),
  ('home_hero_text', 'Interior work and furniture, planned as one.'),
  ('home_interior_title', 'It starts with the room'),
  ('home_interior_text', 'Choose a room to see interior work.'),
  ('home_story_photo', 'stock-living-hall'),
  ('home_story_title', 'Then the pieces come together'),
  ('home_story_text', 'The room and its furniture become one home.'),
  ('home_furniture_title', 'Furniture that belongs in it'),
  ('home_furniture_text', 'Choose what you need to see the pieces.'),
  ('home_contact_title', 'Tell us about your home'),
  ('home_contact_text', 'Send a message on WhatsApp to begin.'),
  ('home_whatsapp_message', 'Hi, I want to know more about interior work and furniture for my home.');

-- Same launch check as before, now also listing settings that still use a starter photo or the PLACEHOLDER value.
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
  WHERE is_placeholder = 1 OR value = 'PLACEHOLDER' OR value LIKE 'stock-%';
