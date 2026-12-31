import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { freshDatabase } from "./database";

type Licence = { source: string; author: string; licence: string };

let database: Awaited<ReturnType<typeof freshDatabase>>;
// Read before any test changes the rows.
let starterPhotos: string[];

beforeAll(async () => {
  database = await freshDatabase();
  starterPhotos = await referencedPhotos();
});

afterAll(async () => {
  await database?.dispose();
});

async function rows<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  return (await database.db.prepare(sql).all<T>()).results;
}

async function referencedPhotos(): Promise<string[]> {
  // Two reads, because D1 allows at most five SELECTs in one UNION.
  const found = await rows<{ photo: string }>(
    `SELECT photo FROM categories UNION SELECT photo FROM project_photos
     UNION SELECT photo FROM products UNION SELECT photo FROM product_photos UNION SELECT photo FROM services`,
  );
  const inSettings = await rows<{ photo: string }>("SELECT value AS photo FROM settings WHERE key LIKE 'home_%_photo'");
  return [...new Set([...found, ...inSettings].map((row) => row.photo))].sort();
}

const manifest = (): Record<string, Licence> => JSON.parse(readFileSync("media/photos.json", "utf8"));

// Width of a lossy, lossless or extended WebP, read from its header.
function webpWidth(file: string): number {
  const b = readFileSync(file);
  expect(b.toString("ascii", 0, 4) + b.toString("ascii", 8, 12)).toBe("RIFFWEBP");
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8 ") return b.readUInt16LE(26) & 0x3fff;
  if (chunk === "VP8L") return (b.readUInt16LE(21) & 0x3fff) + 1;
  return b.readUIntLE(24, 3) + 1;
}

describe("starter content", () => {
  test("has the planned rooms and at least four furniture categories", async () => {
    const found = await rows<{ kind: string; slug: string }>("SELECT kind, slug FROM categories");
    const interior = found.filter((c) => c.kind === "interior").map((c) => c.slug);
    expect(interior).toEqual(expect.arrayContaining(["kitchen", "bedroom", "living-hall", "worship-area"]));
    expect(interior.length).toBeGreaterThan(4);
    expect(found.filter((c) => c.kind === "furniture").length).toBeGreaterThanOrEqual(4);
  });

  test("every category but Bathroom has visible content, and every project has a photo", async () => {
    await expect(
      rows(`SELECT slug FROM categories c WHERE NOT EXISTS
              (SELECT 1 FROM projects p WHERE p.category_id = c.id AND p.visible = 1
               UNION ALL SELECT 1 FROM products f WHERE f.category_id = c.id AND f.visible = 1)`),
    ).resolves.toEqual([{ slug: "bathroom" }]); // no work yet: its page says so
    await expect(
      rows("SELECT title FROM projects p WHERE NOT EXISTS (SELECT 1 FROM project_photos WHERE project_id = p.id)"),
    ).resolves.toEqual([]);
    expect((await rows("SELECT id FROM services")).length).toBeGreaterThanOrEqual(3);
  });

  test("every stock row is flagged and listed by the placeholder query", async () => {
    const [{ total }] = await rows<{ total: number }>(
      `SELECT (SELECT COUNT(*) FROM categories) + (SELECT COUNT(*) FROM projects)
            + (SELECT COUNT(*) FROM products) + (SELECT COUNT(*) FROM services) AS total`,
    );
    expect(await rows("SELECT * FROM placeholders WHERE table_name <> 'settings'")).toHaveLength(total);
    expect(await rows("SELECT label FROM placeholders WHERE table_name = 'settings'")).toEqual(expect.arrayContaining([
      { label: "furniture_text" },
      { label: "furniture_title" },
      { label: "home_hero_photo" },
      { label: "home_story_photo" },
      { label: "intro" },
      { label: "tagline" },
      { label: "whatsapp_number" },
    ]));
    for (const table of ["categories", "projects", "products", "services"]) {
      await expect(rows(`SELECT id FROM ${table} WHERE is_placeholder = 0`)).resolves.toEqual([]);
    }
  });

  test("a deleted product's id is never given to a new product", async () => {
    const last = "SELECT MAX(id) AS id FROM products";
    const [{ id }] = await rows<{ id: number }>(last);
    await database.db.prepare(
      `CREATE TABLE copy AS SELECT * FROM products WHERE id = ${id}`,
    ).run();
    await database.db.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
    await database.db.prepare("UPDATE copy SET id = NULL").run();
    await database.db.prepare("INSERT INTO products SELECT * FROM copy").run();
    const [next] = await rows<{ id: number }>(last);
    expect(next.id).toBeGreaterThan(id);
  });

  test("a row that keeps a stock photo stays listed even when unflagged", async () => {
    const before = (await rows("SELECT * FROM placeholders")).length;
    await database.db.prepare("UPDATE products SET is_placeholder = 0").run();
    await database.db.prepare("UPDATE projects SET is_placeholder = 0").run();
    expect(await rows("SELECT * FROM placeholders")).toHaveLength(before);
  });
});

describe("photos", () => {
  test("every referenced photo exists at 800 and 1600 px", async () => {
    const photos = starterPhotos;
    expect(photos.length).toBeGreaterThan(0);
    for (const photo of photos) {
      for (const width of [800, 1600]) {
        const file = `media/photos/${photo}-${width}.webp`;
        expect(existsSync(file), file).toBe(true);
        expect(webpWidth(file), file).toBe(width);
      }
    }
  });

  test("every referenced photo has a licence record, with no unused records", () => {
    const records = manifest();
    expect(Object.keys(records).sort()).toEqual(starterPhotos);
    for (const [photo, record] of Object.entries(records)) {
      expect(record.source, photo).toMatch(/^https:\/\/(unsplash\.com\/photos|www\.pexels\.com\/photo)\//);
      expect(record.author, photo).not.toBe("");
      expect(record.licence, photo).toMatch(/^(Unsplash|Pexels) License$/);
    }
  });
});
