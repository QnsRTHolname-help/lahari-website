export type Category = { slug: string; name: string; photo: string };
export type Product = { id: number; name: string; price: number; photo: string; slug: string };
export type Service = { id: number; name: string; description: string; photo: string };

export async function listCategories(db: D1Database, kind: "interior" | "furniture"): Promise<Category[]> {
  const { results } = await db
    .prepare("SELECT slug, name, photo FROM categories WHERE kind = ? AND visible = 1 ORDER BY sort_order, id")
    .bind(kind)
    .all<Category>();
  return results;
}

/** The first products of each category, mixed. slug is the category's. */
export async function listProducts(db: D1Database, limit: number): Promise<Product[]> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.name, p.price, p.photo, c.slug FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.visible = 1 AND c.visible = 1 ORDER BY p.sort_order, c.sort_order, p.id LIMIT ?`,
    )
    .bind(limit)
    .all<Product>();
  return results;
}

export async function listServices(db: D1Database): Promise<Service[]> {
  const { results } = await db
    .prepare("SELECT id, name, description, photo FROM services WHERE visible = 1 ORDER BY sort_order, id")
    .all<Service>();
  return results;
}
