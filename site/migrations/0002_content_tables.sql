-- "photo" is a key such as stock-kitchen. The file in R2 is photos/<key>-800.webp or -1600.webp.
-- Keys starting "stock-" are starter photos, listed by the placeholders view until replaced.

CREATE TABLE categories (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('interior', 'furniture')),
  slug TEXT NOT NULL CHECK (slug <> '' AND slug NOT GLOB '*[^a-z0-9-]*'),
  name TEXT NOT NULL CHECK (trim(name) <> ''),
  photo TEXT NOT NULL CHECK (photo <> '' AND photo NOT GLOB '*[^a-z0-9-]*'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  is_placeholder INTEGER NOT NULL DEFAULT 0 CHECK (is_placeholder IN (0, 1)),
  UNIQUE (kind, slug),
  -- Lets projects and products require a category of the right kind.
  UNIQUE (id, kind),
  -- /furniture/products is the All Products page.
  CHECK (NOT (kind = 'furniture' AND slug = 'products'))
) STRICT;

CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL,
  category_kind TEXT NOT NULL DEFAULT 'interior' CHECK (category_kind = 'interior'),
  title TEXT NOT NULL CHECK (trim(title) <> ''),
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  is_placeholder INTEGER NOT NULL DEFAULT 0 CHECK (is_placeholder IN (0, 1)),
  FOREIGN KEY (category_id, category_kind) REFERENCES categories (id, kind)
) STRICT;

CREATE INDEX projects_by_category ON projects (category_id, sort_order);

CREATE TABLE project_photos (
  project_id INTEGER NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  photo TEXT NOT NULL CHECK (photo <> '' AND photo NOT GLOB '*[^a-z0-9-]*'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project_id, photo)
) STRICT;

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL,
  category_kind TEXT NOT NULL DEFAULT 'furniture' CHECK (category_kind = 'furniture'),
  name TEXT NOT NULL CHECK (trim(name) <> ''),
  -- Capital letters, a hyphen and three digits, such as SOFA-012.
  tag TEXT NOT NULL UNIQUE CHECK (
    tag GLOB '[A-Z][A-Z]*-[0-9][0-9][0-9]' AND substr(tag, 1, length(tag) - 4) NOT GLOB '*[^A-Z]*'
  ),
  description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0), -- whole rupees
  photo TEXT NOT NULL CHECK (photo <> '' AND photo NOT GLOB '*[^a-z0-9-]*'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  is_placeholder INTEGER NOT NULL DEFAULT 0 CHECK (is_placeholder IN (0, 1)),
  FOREIGN KEY (category_id, category_kind) REFERENCES categories (id, kind)
) STRICT;

CREATE INDEX products_by_category ON products (category_id, sort_order);

CREATE TABLE services (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK (trim(name) <> ''),
  description TEXT NOT NULL,
  photo TEXT NOT NULL CHECK (photo <> '' AND photo NOT GLOB '*[^a-z0-9-]*'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  is_placeholder INTEGER NOT NULL DEFAULT 0 CHECK (is_placeholder IN (0, 1))
) STRICT;

-- Launch check: this must return no rows.
CREATE VIEW placeholders AS
SELECT 'categories' AS table_name, id, name AS label FROM categories
  WHERE is_placeholder = 1 OR photo LIKE 'stock-%'
UNION ALL
SELECT 'projects', id, title FROM projects
  WHERE is_placeholder = 1
    OR EXISTS (SELECT 1 FROM project_photos WHERE project_id = projects.id AND photo LIKE 'stock-%')
UNION ALL
SELECT 'products', id, tag FROM products
  WHERE is_placeholder = 1 OR photo LIKE 'stock-%'
UNION ALL
SELECT 'services', id, name FROM services
  WHERE is_placeholder = 1 OR photo LIKE 'stock-%';
