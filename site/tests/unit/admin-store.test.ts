import { afterAll, beforeAll, expect, test } from "vitest";
import {
  createItem, deleteItem, listItems, readContact, reorderItems, updateContact, updateItem,
} from "../../lib/admin/store";
import { listProducts } from "../../lib/products";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;
let db: D1Database;

beforeAll(async () => {
  database = await freshDatabase();
  db = database.db;
});

afterAll(async () => {
  await database?.dispose();
});

const sofa = {
  categoryId: 7, name: " Test sofa ", tag: "SOFA-900", description: "For a test.", price: 100,
  photos: ["b-cover", "c-second", "a-third"], visible: true,
};
const status = (code: number, field?: string) =>
  expect.objectContaining({ status: code, ...(field ? { fields: expect.objectContaining({ [field]: expect.any(String) }) } : {}) });

test("a product is created, edited and deleted, with its photos in order", async () => {
  const created = await createItem(db, "products", sofa);
  expect(created).toMatchObject({ ...sofa, name: "Test sofa", isPlaceholder: false });
  expect((await listProducts(db, "sofas")).at(-1)?.tag).toBe("SOFA-900");

  const edited = await updateItem(db, "products", created.id, { photos: ["a-third", "b-cover"], price: 250 });
  expect(edited).toMatchObject({ photos: ["a-third", "b-cover"], price: 250, name: "Test sofa" });

  await updateItem(db, "products", created.id, { visible: false });
  expect((await listProducts(db)).map((p) => p.tag)).not.toContain("SOFA-900");
  expect((await listItems(db, "products")).map((p) => p.tag)).toContain("SOFA-900");

  await deleteItem(db, "products", created.id);
  await expect(deleteItem(db, "products", created.id)).rejects.toEqual(status(404));
  expect(await db.prepare("SELECT * FROM product_photos WHERE product_id = ?").bind(created.id).first()).toBeNull();
});

test("works, services and categories can be created and edited", async () => {
  const work = await createItem(db, "works", { categoryId: 1, title: "W", description: "D", photos: ["z", "a"], visible: true });
  expect((await updateItem(db, "works", work.id, { title: "W2" })).photos).toEqual(["z", "a"]);
  const service = await createItem(db, "services", { name: "S", description: "D", photo: "p", visible: false });
  expect((await listItems(db, "services")).at(-1)).toEqual(service);
  const category = await createItem(db, "categories", { kind: "furniture", slug: "stools", name: "Stools", photo: "p", visible: true });
  expect(category.itemCount).toBe(0);
  await deleteItem(db, "categories", category.id);
});

test("bad input is refused with the field's name", async () => {
  await expect(createItem(db, "products", { ...sofa, price: -1 })).rejects.toEqual(status(400, "price"));
  await expect(createItem(db, "products", { ...sofa, tag: "SOFA-001" })).rejects.toEqual(status(409, "tag"));
  await expect(createItem(db, "products", { ...sofa, categoryId: 1 })).rejects.toEqual(status(400, "categoryId"));
  await expect(updateItem(db, "products", 1, { id: 5, is_placeholder: 0 })).rejects.toEqual(status(400));
  await expect(deleteItem(db, "categories", 7)).rejects.toEqual(status(409));
});

test("hiding a sample keeps it a sample; other edits do not, except while a stock photo is used", async () => {
  expect((await updateItem(db, "products", 1, { visible: false })).isPlaceholder).toBe(true);
  expect((await updateItem(db, "products", 1, { price: 5, visible: true })).isPlaceholder).toBe(true);
  expect((await updateItem(db, "products", 1, { photos: ["mine"] })).isPlaceholder).toBe(false);
});

test("a new order needs exactly one whole group", async () => {
  await reorderItems(db, "products", [2, 1]);
  expect((await listProducts(db, "sofas")).map((p) => p.id)).toEqual([2, 1]);
  await reorderItems(db, "categories", [8, 7, 9, 10]);
  expect((await listProducts(db))[0].categorySlug).toBe("beds");
  for (const ids of [[1], [1, 2, 3, 4], [1, 999]]) {
    await expect(reorderItems(db, "products", ids)).rejects.toEqual(status(409));
  }
  for (const ids of [[], [1, 1], ["1"], null]) await expect(reorderItems(db, "products", ids)).rejects.toEqual(status(400));
});

test("contact details are saved, and emptied details count as not set", async () => {
  const address = "1st Floor, Smart City Complex, Thiruvail, Vamanjoor, Mangaluru, Karnataka 575028";
  const saved = await readContact(db);
  expect(saved).toMatchObject({ whatsappNumber: "918310084646", phone: "918310084646", address });
  expect(new URL(saved.mapUrl ?? "").searchParams.get("query")).toBe(address);
  expect(await updateContact(db, { whatsappNumber: "910000000000", address: " A road " })).toMatchObject({
    whatsappNumber: "910000000000", address: "A road",
  });
  expect((await updateContact(db, { address: "" })).address).toBeNull();
  // The contact page reads these exact keys.
  await updateContact(db, { phone: "910000000001", mapUrl: "https://maps.example/x" });
  const { results } = await db.prepare("SELECT key, value FROM settings WHERE key IN ('phone', 'map_url') ORDER BY key").all();
  expect(results).toEqual([{ key: "map_url", value: "https://maps.example/x" }, { key: "phone", value: "910000000001" }]);
  await expect(updateContact(db, { whatsappNumber: "12" })).rejects.toEqual(status(400, "whatsappNumber"));
  await expect(updateContact(db, { mapUrl: "javascript:alert(1)" })).rejects.toEqual(status(400, "mapUrl"));
});
