import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { listCategories } from "../../lib/content";
import { photoKey, photoSrcSet } from "../../lib/photos";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

describe("photos", () => {
  test("lists both stored widths", () => {
    expect(photoSrcSet("stock-kitchen")).toBe(
      "/media/stock-kitchen-800.webp 800w, /media/stock-kitchen-1600.webp 1600w",
    );
  });

  test("only maps photo file names to a storage key", () => {
    expect(photoKey("stock-kitchen-800.webp")).toBe("photos/stock-kitchen-800.webp");
    for (const file of ["../secret-800.webp", "stock-kitchen-900.webp", "stock-kitchen-800.svg", ""]) {
      expect(photoKey(file), file).toBeNull();
    }
  });
});

describe("listCategories", () => {
  test("returns one kind in order, marked as placeholder", async () => {
    const found = await listCategories(database.db, "interior");
    expect(found.slice(0, 4).map((c) => c.slug)).toEqual(["kitchen", "bedroom", "living-hall", "worship-area"]);
    expect(found.every((c) => c.isPlaceholder)).toBe(true);
  });

  test("leaves out hidden categories", async () => {
    await database.db.prepare("UPDATE categories SET visible = 0 WHERE slug = 'sofas'").run();
    expect((await listCategories(database.db, "furniture")).map((c) => c.slug)).not.toContain("sofas");
  });
});
