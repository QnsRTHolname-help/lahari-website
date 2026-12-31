import { listCategories, type Category } from "./content";

const KEYS = [
  "hero_photo", "hero_title", "hero_text",
  "interior_title", "interior_text",
  "story_photo", "story_title", "story_text",
  "furniture_title", "furniture_text",
  "contact_title", "contact_text", "whatsapp_message",
] as const;

export type HomeText = Record<(typeof KEYS)[number], string>;
export type HomeContent = { text: HomeText; interior: Category[]; furniture: Category[] };

async function readHomeText(db: D1Database): Promise<HomeText> {
  const { results } = await db
    .prepare("SELECT key, value FROM settings WHERE key LIKE 'home_%'")
    .all<{ key: string; value: string }>();
  const found = new Map(results.map((row) => [row.key, row.value]));
  return Object.fromEntries(
    KEYS.map((key) => {
      const value = found.get(`home_${key}`);
      if (value === undefined) throw new Error(`Missing setting: home_${key}`);
      return [key, value];
    }),
  ) as HomeText;
}

// The home page shows the first four of each kind.
export async function readHome(db: D1Database): Promise<HomeContent> {
  const [text, interior, furniture] = await Promise.all([
    readHomeText(db),
    listCategories(db, "interior"),
    listCategories(db, "furniture"),
  ]);
  return { text, interior: interior.slice(0, 4), furniture: furniture.slice(0, 4) };
}
