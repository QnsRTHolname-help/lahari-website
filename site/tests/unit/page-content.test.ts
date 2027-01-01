import { afterAll, beforeAll, expect, test } from "vitest";
import { checkPageContent, CONTENT_FIELDS, fieldsOf, PAGES, readPageContent, type PageName } from "../../lib/page-content";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;
beforeAll(async () => {
  database = await freshDatabase();
});
afterAll(async () => {
  await database?.dispose();
});

test("every field has its own key and a starting value that passes its own check", () => {
  const fields = (Object.keys(PAGES) as PageName[]).flatMap(fieldsOf);
  expect(CONTENT_FIELDS.size).toBe(fields.length);
  expect(checkPageContent(Object.fromEntries(fields.map(({ key, fallback }) => [key, fallback])))).toEqual({});
});

test.each([
  ["home_hero_title", " "],
  ["home_hero_title", "two\nlines"],
  ["home_hero_title", "x".repeat(81)],
  ["home_statement_text", "x".repeat(501)],
  ["home_statement_text", 5],
  ["home_hero_photo", ""],
  ["home_hero_photo", "../secret"],
  ["whatsapp_number", "919876543210"],
  ["constructor", "x"],
])("%s can't be set to %j", (key, value) => {
  expect(Object.keys(checkPageContent({ [key]: value }))).toEqual([key]);
});

test("the logo may be empty", () => {
  expect(checkPageContent({ site_logo: "" })).toEqual({});
});

test("a page shows saved words, and the starting words for anything not saved", async () => {
  await database.db
    .prepare("INSERT INTO settings (key, value) VALUES ('services_title', 'What we do') ON CONFLICT (key) DO UPDATE SET value = excluded.value")
    .run();
  const content = await readPageContent(database.db, "services");
  expect(content.services_title).toBe("What we do");
  expect(content.services_button).toBe("Enquire on WhatsApp");
  expect(Object.keys(content)).toEqual(Object.keys(PAGES.services.fields));
});
