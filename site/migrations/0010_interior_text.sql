-- Interior page words, for the admin to edit. Drafts, so they count as placeholders until the client agrees them.
-- lib/page-content.ts lists every key and its fallback.
INSERT INTO settings (key, value, is_placeholder) VALUES
  ('interior_page_title', 'Interior work', 1),
  ('interior_page_text', 'See rooms by type, then tell us about your place and budget.', 1),
  ('interior_empty_text', 'We are still adding work for this room. See all works, or answer the questions below and we will talk about your idea.', 1),
  ('budget_title', 'Plan your interior', 1),
  ('budget_place_question', 'Which place is it?', 1),
  ('budget_areas_question', 'Which areas need work?', 1),
  ('budget_rooms_question', 'How many rooms in total?', 1),
  ('budget_amount_question', 'What is your budget?', 1),
  ('budget_ready_title', 'Ready to send', 1),
  ('budget_message', 'Hi, I want interior work for my place.', 1);
