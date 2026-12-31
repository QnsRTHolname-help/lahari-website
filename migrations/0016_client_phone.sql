-- The client's number, given on 2026-12-31. Used for WhatsApp and for calls, and editable under /admin/contact.
-- A number already saved in the admin panel is kept.
INSERT INTO settings (key, value) VALUES ('whatsapp_number', '918310084646'), ('phone', '918310084646')
ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE value = 'PLACEHOLDER';
