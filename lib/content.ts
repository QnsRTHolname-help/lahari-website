export type CategoryKind = "interior" | "furniture";
export type Category = { slug: string; name: string; photo: string; isPlaceholder: boolean };

type CategoryRow = { slug: string; name: string; photo: string; is_placeholder: number };

export async function listCategories(db: D1Database, kind: CategoryKind): Promise<Category[]> {
  const { results } = await db
    .prepare(
      `SELECT slug, name, photo, (is_placeholder = 1 OR photo LIKE 'stock-%') AS is_placeholder
       FROM categories WHERE kind = ? AND visible = 1 ORDER BY sort_order, id`,
    )
    .bind(kind)
    .all<CategoryRow>();
  return results.map(({ is_placeholder, ...row }) => ({ ...row, isPlaceholder: is_placeholder === 1 }));
}
