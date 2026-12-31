import type { PageContent } from "./page-content";

export type InteriorWork = {
  id: number;
  title: string;
  description: string;
  category: string; // the category's slug
  photos: string[]; // at least one
  sample: boolean; // still starter content
};

export type Place = { name: string; areas: string[] };

// Old links keep working: the room on the left is now shown in the one on the right.
export const MOVED_ROOMS: Readonly<Record<string, string>> = { "dining-area": "living-hall" };

// Every visible work that has a photo, room by room.
export async function listInteriorWorks(db: D1Database): Promise<InteriorWork[]> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.title, p.description, p.is_placeholder AS placeholder, c.slug AS category,
              (SELECT json_group_array(photo ORDER BY sort_order, photo)
                 FROM project_photos WHERE project_id = p.id) AS photos
         FROM projects p JOIN categories c ON c.id = p.category_id
        WHERE p.visible = 1 AND c.visible = 1
        ORDER BY c.sort_order, c.id, p.sort_order, p.id`,
    )
    .all<Omit<InteriorWork, "photos" | "sample"> & { photos: string; placeholder: number }>();
  return results
    .map(({ placeholder, photos, ...work }) => {
      const list = JSON.parse(photos) as string[];
      return { ...work, photos: list, sample: placeholder === 1 || list.some((photo) => photo.startsWith("stock-")) };
    })
    .filter((work) => work.photos.length > 0);
}

// The kinds of place in the planner, each with its own areas. The admin writes the areas separated by commas.
export function plannerPlaces(text: PageContent<"interior">): Place[] {
  const areas = (value: string) => [...new Set(value.split(/[,\n]/).map((area) => area.trim()).filter(Boolean))];
  return [
    { name: "House", areas: areas(text.budget_house_areas) },
    { name: "Apartment", areas: areas(text.budget_apartment_areas) },
    { name: "Office", areas: areas(text.budget_office_areas) },
    { name: "Shop", areas: areas(text.budget_shop_areas) },
    { name: "Other", areas: areas(text.budget_other_areas) },
  ];
}
