import { afterAll, beforeAll, expect, test } from "vitest";
import { listInteriorWorks, readInteriorText } from "../../lib/interior";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
  await database.db.batch(
    [
      "INSERT INTO project_photos (project_id, photo, sort_order) VALUES (1, 'a-second', 2), (1, 'z-first', -1)",
      "INSERT INTO categories (id, kind, slug, name, photo, sort_order) VALUES (50, 'interior', 'garden', 'Garden', 'p', 50)",
      "UPDATE projects SET visible = 0 WHERE id = 2",
      "UPDATE categories SET visible = 0 WHERE slug = 'home-office'",
    ].map((sql) => database.db.prepare(sql)),
  );
});

afterAll(async () => {
  await database?.dispose();
});

test("lists all works, without hidden works or works in hidden categories", async () => {
  expect((await listInteriorWorks(database.db)).map((work) => work.id)).toEqual([1, 3, 4, 5]);
});

test("filters to one category, with photos in order", async () => {
  const works = await listInteriorWorks(database.db, "kitchen");
  expect(works).toHaveLength(1);
  expect(works[0]).toMatchObject({ categoryName: "Kitchen", photos: ["z-first", "stock-kitchen", "a-second"] });
});

test("gives an empty list for an empty or unknown category", async () => {
  await expect(listInteriorWorks(database.db, "garden")).resolves.toEqual([]);
  await expect(listInteriorWorks(database.db, "' OR 1=1 --")).resolves.toEqual([]);
});

test("reads the page's words", async () => {
  const text = await readInteriorText(database.db);
  expect(text.title).toBe("Interior work");
  expect(text.empty).not.toBe("");
});
