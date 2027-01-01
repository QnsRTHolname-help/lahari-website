-- Starter text rewritten to describe the replaced stock photos. Rows the client has edited are left alone.
UPDATE projects SET description = 'A wood headboard wall, grey bedding and a chair.' WHERE id = 2 AND is_placeholder = 1;
UPDATE projects SET description = 'Pale seating, round coffee tables and a large painting.' WHERE id = 3 AND is_placeholder = 1;
UPDATE projects SET title = 'Home mandir', description = 'A white lattice mandir with wooden drawers, a small Ganesha and lamps.' WHERE id = 4 AND is_placeholder = 1;
UPDATE projects SET description = 'A desk by the window in a bedroom.' WHERE id = 6 AND is_placeholder = 1;
UPDATE products SET description = 'Deep green velvet sofa on wooden legs.' WHERE tag = 'SOFA-001' AND is_placeholder = 1;
UPDATE products SET description = 'Low dark wood platform bed.' WHERE tag = 'BED-002' AND is_placeholder = 1;
UPDATE products SET description = 'Cushioned blue armchair on wooden legs.' WHERE tag = 'CHAIR-002' AND is_placeholder = 1;
