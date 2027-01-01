-- The home page now starts from the words in lib/page-content.ts. Remove the draft words of 0006, which would hide them.
DELETE FROM settings WHERE key IN (
  'home_interior_text', 'home_story_photo', 'home_story_text',
  'home_furniture_text', 'home_contact_title', 'home_contact_text'
);
-- These keys are still used, so words already changed in the admin panel are kept.
DELETE FROM settings WHERE (key, value) IN (VALUES
  ('home_hero_title', 'One home, made together'),
  ('home_hero_text', 'Interior work and furniture, planned as one.'),
  ('home_story_title', 'Then the pieces come together'),
  ('home_interior_title', 'It starts with the room'),
  ('home_furniture_title', 'Furniture that belongs in it'),
  ('home_whatsapp_message', 'Hi, I want to know more about interior work and furniture for my home.')
);
