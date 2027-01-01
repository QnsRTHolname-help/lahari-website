-- The four services Qns asked for. Descriptions are still samples, and only untouched
-- starter rows are replaced, so a service the client has added or edited is kept.
DELETE FROM services WHERE is_placeholder = 1;
INSERT INTO services (name, description, photo, sort_order, is_placeholder) VALUES
  ('Construction', 'Building work for a new home or an extension, from the first plan to the finished rooms.', 'stock-service-home', 1, 1),
  ('Interior design', 'Layouts, colours, lighting and finishes planned together for one room or the whole home.', 'stock-living-hall', 2, 1),
  ('Custom furniture', 'Furniture made to your size, wood and finish.', 'stock-service-carpentry', 3, 1),
  ('Renovation', 'New life for the rooms you already have, such as a kitchen that needs more storage.', 'stock-service-kitchen', 4, 1);
