-- The new home page.
-- whatsapp_number is taken from the client's public Instagram and is NOT CONFIRMED. Confirm it before launch.
INSERT INTO settings (key, value) VALUES
  ('whatsapp_number', '918123808308'),
  ('whatsapp_message', 'Hi, I visited your website and would love help designing my home.'),
  ('hero_title', 'Interior and furniture, one masterpiece of a home'),
  ('statement_text', 'A home feels right when the walls, the light and the furniture are planned together'),
  ('closing_title', 'Let''s design your home'),
  ('closing_button', 'Chat on WhatsApp'),
  ('intro_welcome', 'Welcome to Lahari Furnitures and Interiors'),
  ('intro_question', 'What are you interested in?'),
  ('intro_interior', 'Interior'),
  ('intro_furniture', 'Furniture'),
  ('intro_both', 'Both'),
  ('intro_skip', 'Skip'),
  ('step_1', 'It starts with an empty room'),
  ('step_2', 'Walls and flooring set the mood'),
  ('step_3', 'Light makes it warm'),
  ('step_4', 'A rug marks where people gather'),
  ('step_5', 'The sofa takes its place'),
  ('step_6', 'A table within easy reach'),
  ('step_7', 'Storage and art on the walls'),
  ('step_8', 'A chair and some green'),
  ('step_9', 'One finished home');

UPDATE settings SET value = 'From an empty room to home' WHERE key = 'story_title';

-- The old scroll story is gone.
DELETE FROM settings WHERE key IN ('story_line_1', 'story_line_2', 'story_line_3', 'story_photo', 'story_alt');
