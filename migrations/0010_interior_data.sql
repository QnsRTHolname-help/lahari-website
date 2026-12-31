-- Animations have no off switch or replay, and the interior page's copy is now in lib/interior-data.ts.
DELETE FROM settings WHERE key IN ('motion_on', 'motion_off', 'intro_replay', 'interior_empty', 'sample_label');

-- Home page room names match the interior page. Names the client has edited are left alone.
UPDATE categories SET name = 'Living Room' WHERE kind = 'interior' AND slug = 'living-hall' AND name = 'Living Hall';
UPDATE categories SET name = 'Office' WHERE kind = 'interior' AND slug = 'home-office' AND name = 'Home Office';
