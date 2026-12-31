import { afterAll, beforeAll, expect, test } from "vitest";
import { readAllPageContent, updatePageContent } from "../../lib/admin/page-content";
import { CONTENT_FIELDS, readPageContent } from "../../lib/page-content";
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

test("lists every editable field, and which are still samples", async () => {
  const { values, samples } = await readAllPageContent(db);
  expect(Object.keys(values)).toEqual([...CONTENT_FIELDS.keys()]);
  expect(samples).toEqual(expect.arrayContaining(["tagline", "intro", "home_hero_photo"]));
  expect(samples).not.toContain("nav_interior");
});

test("saved words reach the public page and stop being samples", async () => {
  const { values, samples } = await updatePageContent(db, { tagline: "  Made for you ", home_hero_photo: "upload-1", cart_title: "Your ಕಾರ್ಟ್" });
  expect(values).toMatchObject({ tagline: "Made for you", home_hero_photo: "upload-1" });
  expect(samples).not.toContain("tagline");
  expect(samples).not.toContain("home_hero_photo");
  expect((await readPageContent(db, "shared")).tagline).toBe("Made for you");
  expect((await readPageContent(db, "cart")).cart_title).toBe("Your ಕಾರ್ಟ್");
});

test("one bad value stops the whole save, and other settings can't be reached", async () => {
  const refused = (key: string) => expect.objectContaining({ status: 400, fields: { [key]: expect.any(String) } });
  await expect(updatePageContent(db, { intro: "New", tagline: "" })).rejects.toEqual(refused("tagline"));
  await expect(updatePageContent(db, { intro: "New", whatsapp_number: "1" })).rejects.toEqual(refused("whatsapp_number"));
  await expect(updatePageContent(db, { site_name: "X" })).rejects.toEqual(refused("site_name"));
  await expect(updatePageContent(db, { home_hero_photo: "../x" })).rejects.toEqual(refused("home_hero_photo"));
  await expect(updatePageContent(db, {})).rejects.toEqual(expect.objectContaining({ status: 400 }));
  expect((await readAllPageContent(db)).values.intro).not.toBe("New");
});
