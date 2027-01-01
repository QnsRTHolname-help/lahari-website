import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

const run = (sql: string, ...values: unknown[]) => database.db.prepare(sql).bind(...values).run();

const idOf = (kind: string) => `(SELECT MIN(id) FROM categories WHERE kind = '${kind}')`;

function insertProduct(changes: Record<string, unknown> = {}, kind = "furniture") {
  const row = { name: "Test sofa", tag: "TEST-001", description: "d", price: 100, photo: "a-photo", ...changes };
  return run(
    `INSERT INTO products (category_id, name, tag, description, price, photo) VALUES (${idOf(kind)}, ?, ?, ?, ?, ?)`,
    ...Object.values(row),
  );
}

describe("constraints", () => {
  test("accepts a good product", async () => {
    await expect(insertProduct()).resolves.toBeDefined();
  });

  test.each([
    ["a duplicate tag", { tag: "TEST-001" }],
    ["a lowercase tag", { tag: "sofa-002" }],
    ["a tag without three digits", { tag: "SOFA-2" }],
    ["a tag with symbols", { tag: "SO;A-002" }],
    ["a zero price", { tag: "TEST-002", price: 0 }],
    ["a negative price", { tag: "TEST-002", price: -5 }],
    ["a fractional price", { tag: "TEST-002", price: 99.5 }],
    ["a text price", { tag: "TEST-002", price: "cheap" }],
    ["a blank name", { tag: "TEST-002", name: "  " }],
    ["a missing description", { tag: "TEST-002", description: null }],
    ["a photo path", { tag: "TEST-002", photo: "../secret" }],
  ])("rejects %s", async (_, changes) => {
    await expect(insertProduct(changes)).rejects.toThrow();
  });

  test("rejects a product in an interior category", async () => {
    await expect(insertProduct({ tag: "TEST-003" }, "interior")).rejects.toThrow(/FOREIGN KEY/);
  });

  test("rejects a project in a furniture category", async () => {
    await expect(
      run(`INSERT INTO projects (category_id, title, description) VALUES (${idOf("furniture")}, 't', 'd')`),
    ).rejects.toThrow(/FOREIGN KEY/);
  });

  test("rejects an unknown kind, a repeated slug and the reserved furniture slug", async () => {
    const insert = "INSERT INTO categories (kind, slug, name, photo) VALUES (?, ?, 'n', 'p')";
    await expect(run(insert, "garden", "lawn")).rejects.toThrow(/CHECK/);
    await expect(run(insert, "interior", "kitchen")).rejects.toThrow(/UNIQUE/);
    await expect(run(insert, "furniture", "products")).rejects.toThrow(/CHECK/);
  });

  test("refuses to delete a category that still has content", async () => {
    await expect(run("DELETE FROM categories")).rejects.toThrow(/FOREIGN KEY/);
  });

  test("deleting a project removes its photo rows", async () => {
    await run("DELETE FROM projects WHERE id = (SELECT MIN(id) FROM projects)");
    const orphans = await run("SELECT * FROM project_photos WHERE project_id NOT IN (SELECT id FROM projects)");
    expect(orphans.results).toEqual([]);
  });
});
