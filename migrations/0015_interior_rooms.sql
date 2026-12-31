-- The rooms and wording Qns asked for on the interior page. Rows the client has edited are left alone.
UPDATE categories SET name = 'Living Room' WHERE kind = 'interior' AND slug = 'living-hall' AND name = 'Living Hall';
UPDATE categories SET name = 'Office' WHERE kind = 'interior' AND slug = 'home-office' AND name = 'Home Office';

-- Bathroom has no work yet, so its page says so. The photo is a stand-in that only the admin sees.
INSERT INTO categories (kind, slug, name, photo, sort_order, is_placeholder)
  VALUES ('interior', 'bathroom', 'Bathroom', 'stock-service-home', 5, 1);

-- Dining work is shown with living rooms. lib/interior.ts sends the old address there.
UPDATE projects SET sort_order = 1, category_id = (SELECT id FROM categories WHERE kind = 'interior' AND slug = 'living-hall')
  WHERE category_id = (SELECT id FROM categories WHERE kind = 'interior' AND slug = 'dining-area' AND is_placeholder = 1);
DELETE FROM categories WHERE kind = 'interior' AND slug = 'dining-area' AND is_placeholder = 1;

UPDATE projects SET title = 'Light living room' WHERE title = 'Light living hall' AND is_placeholder = 1;

UPDATE settings SET value = 'Interiors' WHERE key = 'interior_page_title' AND is_placeholder = 1;
UPDATE settings SET value = 'Pick a room to see the work, then plan your own below' WHERE key = 'interior_page_text' AND is_placeholder = 1;
UPDATE settings SET value = 'Tell us about yours and we can talk it through.' WHERE key = 'interior_empty_text' AND is_placeholder = 1;
UPDATE settings SET value = 'Plan your budget' WHERE key = 'budget_title' AND is_placeholder = 1;
UPDATE settings SET value = 'What kind of place is it?' WHERE key = 'budget_place_question' AND is_placeholder = 1;
UPDATE settings SET value = 'Which areas should we design?' WHERE key = 'budget_areas_question' AND is_placeholder = 1;
UPDATE settings SET value = 'How many rooms?' WHERE key = 'budget_rooms_question' AND is_placeholder = 1;
UPDATE settings SET value = 'Your plan' WHERE key = 'budget_ready_title' AND is_placeholder = 1;

INSERT INTO settings (key, value, is_placeholder) VALUES
  ('interior_empty_title', 'No {room} work to show yet', 1),
  ('budget_button', 'Contact us on WhatsApp', 1),
  ('budget_house_areas', 'Kitchen, Bedroom, Living Room, Dining Area, Worship Area, Bathroom, Office', 1),
  ('budget_apartment_areas', 'Kitchen, Bedroom, Living Room, Dining Area, Worship Area, Bathroom, Office, Balcony', 1),
  ('budget_office_areas', 'Reception, Workstations, Cabin, Meeting Room, Pantry, Washroom', 1),
  ('budget_shop_areas', 'Shopfront, Display Area, Billing Counter, Trial Room, Storage, Washroom', 1),
  ('budget_other_areas', 'Whole Space, Entrance, Seating Area, Kitchen, Storage, Washroom', 1);
