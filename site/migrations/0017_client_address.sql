-- The client's address, given on 2026-12-31. The map link searches Google Maps for it, because no exact link was given.
-- Both can be changed under /admin/contact. Anything already saved there is kept.
INSERT INTO settings (key, value) VALUES
  ('address', '1st Floor, Smart City Complex, Thiruvail, Vamanjoor, Mangaluru, Karnataka 575028'),
  ('map_url', 'https://www.google.com/maps/search/?api=1&query=1st%20Floor%2C%20Smart%20City%20Complex%2C%20Thiruvail%2C%20Vamanjoor%2C%20Mangaluru%2C%20Karnataka%20575028')
ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE value = 'PLACEHOLDER';
