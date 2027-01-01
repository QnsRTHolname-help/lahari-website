import { afterAll, beforeAll, expect, test } from "vitest";
import { findProduct, listProducts, listProductsById, parseIds } from "../../lib/products";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

const run = (sql: string) => database.db.prepare(sql).run();
const tags = (products: { tag: string }[]) => products.map((product) => product.tag);

test("lists all products, or one category, and marks samples", async () => {
  const all = await listProducts(database.db);
  expect(tags(all)).toEqual([
    "SOFA-001", "SOFA-002", "BED-001", "BED-002", "DINE-001", "DINE-002", "CHAIR-001", "CHAIR-002",
  ]);
  expect(all.every((product) => product.isPlaceholder)).toBe(true);
  expect(tags(await listProducts(database.db, "beds"))).toEqual(["BED-001", "BED-002"]);
  expect(await listProducts(database.db, "no-such-category")).toEqual([]);
});

test("a product's gallery starts with its main photo", async () => {
  const sofa = await findProduct(database.db, "SOFA-001");
  expect(sofa?.photos).toEqual(["stock-sofa-green", "stock-sofa-green-detail"]);
  expect(await findProduct(database.db, "SOFA-999")).toBeNull();
});

test("hidden products and categories disappear everywhere", async () => {
  await run("UPDATE products SET visible = 0 WHERE tag = 'SOFA-002'");
  await run("UPDATE categories SET visible = 0 WHERE slug = 'chairs'");
  expect(tags(await listProducts(database.db))).toEqual(["SOFA-001", "BED-001", "BED-002", "DINE-001", "DINE-002"]);
  expect(await findProduct(database.db, "SOFA-002")).toBeNull();
  expect(await findProduct(database.db, "CHAIR-001")).toBeNull();
  expect(tags(await listProductsById(database.db, [1, 2, 7]))).toEqual(["SOFA-001"]);
});

test("reads a list of ids and refuses anything else", () => {
  expect(parseIds("3,1,3")).toEqual([3, 1]);
  for (const bad of [null, "", "0", "1,", "a", "1;2", "-1", Array.from({ length: 51 }, (_, i) => i + 1).join(",")]) {
    expect(parseIds(bad)).toBeNull();
  }
});
