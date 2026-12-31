import { readSetting } from "./settings";

export type InteriorWork = {
  id: number;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  photos: string[];
};

// Every visible work, or only those of one category.
export async function listInteriorWorks(db: D1Database, categorySlug: string | null = null): Promise<InteriorWork[]> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.title, p.description, c.slug AS categorySlug, c.name AS categoryName,
              (SELECT json_group_array(photo ORDER BY sort_order, photo)
                 FROM project_photos WHERE project_id = p.id) AS photos
         FROM projects p JOIN categories c ON c.id = p.category_id
        WHERE p.visible = 1 AND c.visible = 1 AND (?1 IS NULL OR c.slug = ?1)
        ORDER BY c.sort_order, c.id, p.sort_order, p.id`,
    )
    .bind(categorySlug)
    .all<Omit<InteriorWork, "photos"> & { photos: string }>();
  return results.map((row) => ({ ...row, photos: JSON.parse(row.photos) as string[] }));
}

export type InteriorText = { title: string; intro: string; empty: string };

export async function readInteriorText(db: D1Database): Promise<InteriorText> {
  const [title, intro, empty] = await Promise.all(
    ["interior_page_title", "interior_page_text", "interior_empty_text"].map(async (key) => {
      const value = await readSetting(db, key);
      if (value === null) throw new Error(`Missing setting: ${key}`);
      return value;
    }),
  );
  return { title, intro, empty };
}
