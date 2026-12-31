import { afterAll, beforeAll, expect, test } from "vitest";
import { readHome } from "../../lib/home";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

test("reads the words and the first four categories of each kind", async () => {
  const home = await readHome(database.db);
  expect(home.interior.map((c) => c.slug)).toEqual(["kitchen", "bedroom", "living-hall", "worship-area"]);
  expect(home.furniture.map((c) => c.slug)).toEqual(["sofas", "beds", "dining-tables", "chairs"]);
  expect(Object.values(home.text).every((value) => value !== "")).toBe(true);
});

test("names the setting that is missing", async () => {
  await database.db.prepare("DELETE FROM settings WHERE key = 'home_hero_title'").run();
  await expect(readHome(database.db)).rejects.toThrow("Missing setting: home_hero_title");
});
