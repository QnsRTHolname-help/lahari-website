-- Text for the interior page.
INSERT INTO settings (key, value) VALUES
  ('see_all_work', 'See all work'),
  ('interior_empty', 'There is no work to show for this room yet'),
  ('sample_label', 'Sample photo');

-- Headlines and captions drop their closing period. Text the client has edited is left alone.
UPDATE settings SET value = rtrim(value, '.') WHERE
  (key = 'tagline' AND value = 'One home, from the walls to the sofa.') OR
  (key = 'story_line_1' AND value = 'Start with the room: walls, floor and light.') OR
  (key = 'story_line_2' AND value = 'Bring in the furniture.') OR
  (key = 'story_line_3' AND value = 'Together they become one home.');
