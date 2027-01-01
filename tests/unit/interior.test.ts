import { afterAll, beforeAll, expect, test } from "vitest";
import { listCategories } from "../../lib/content";
import { listInteriorWorks } from "../../lib/interior";
import { fieldsOf, readPageContent } from "../../lib/page-content";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

test("has the rooms Qns asked for, in order", async () => {
  expect((await listCategories(database.db, "interior")).map(({ name }) => name)).toEqual([
    "Kitchen", "Bedroom", "Living Room", "Worship Area", "Bathroom", "Office",
  ]);
});

test("the seeded words match the fallbacks the admin lists", async () => {
  const text = await readPageContent(database.db, "interior");
  expect(text).toEqual(Object.fromEntries(fieldsOf("interior").map(({ key, fallback }) => [key, fallback])));
});

test("lists works room by room, marks samples, and shows dining work with living rooms", async () => {
  const works = await listInteriorWorks(database.db);
  expect(works.map(({ category }) => category)).toEqual([
    "kitchen", "bedroom", "living-hall", "living-hall", "worship-area", "home-office",
  ]);
  expect(works.every(({ sample }) => sample)).toBe(true);
});

test("leaves out hidden works, works in hidden rooms and works without a photo, and keeps photos in order", async () => {
  await database.db.batch(
    [
      "INSERT INTO project_photos (project_id, photo, sort_order) VALUES (1, 'a-second', 2), (1, 'z-first', -1)",
      "UPDATE projects SET visible = 0 WHERE id = 2",
      "UPDATE categories SET visible = 0 WHERE slug = 'home-office'",
      "DELETE FROM project_photos WHERE project_id = 4",
    ].map((sql) => database.db.prepare(sql)),
  );
  const works = await listInteriorWorks(database.db);
  expect(works.map(({ id }) => id)).toEqual([1, 3, 5]);
  expect(works[0].photos).toEqual(["z-first", "stock-kitchen", "a-second"]);
});
