import { CONTENT_FIELDS, checkPageContent } from "../page-content";
import { RequestError } from "../requests";

export type AdminPageContent = {
  values: Record<string, string>; // every editable key, with the fallback where nothing is saved
  samples: string[]; // keys still marked as a sample, or showing a stock photo
};

export async function readAllPageContent(db: D1Database): Promise<AdminPageContent> {
  const { results } = await db
    .prepare("SELECT key, value, is_placeholder FROM settings")
    .all<{ key: string; value: string; is_placeholder: number }>();
  const stored = new Map(results.map((row) => [row.key, row]));
  const values: Record<string, string> = {};
  const samples: string[] = [];
  for (const [key, field] of CONTENT_FIELDS) {
    const row = stored.get(key);
    values[key] = row?.value ?? field.fallback;
    if (row?.is_placeholder === 1 || (field.kind === "photo" && values[key].startsWith("stock-"))) samples.push(key);
  }
  return { values, samples };
}

// Saves every change or none of them. Saved words are the client's own, so they stop being samples.
export async function updatePageContent(db: D1Database, changes: Record<string, unknown>): Promise<AdminPageContent> {
  if (Object.keys(changes).length === 0) throw new RequestError(400, "There is nothing to save.");
  const errors = checkPageContent(changes);
  if (Object.keys(errors).length > 0) throw new RequestError(400, "Check the marked fields.", errors);

  const trimmed = Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, (value as string).trim()]));
  await db
    .prepare(
      `INSERT INTO settings (key, value, is_placeholder) SELECT key, value, 0 FROM json_each(?) WHERE true
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, is_placeholder = 0`,
    )
    .bind(JSON.stringify(trimmed))
    .run();
  return readAllPageContent(db);
}
