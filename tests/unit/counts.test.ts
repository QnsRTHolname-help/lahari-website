import { afterAll, beforeAll, expect, test } from "vitest";
import { countEvent, readStats } from "../../lib/counts";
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

test("adds up real pages and products, and ignores made-up ones", async () => {
  const good = [
    ["visit", ""], ["page_view", "/"], ["page_view", "/"], ["page_view", "/interior/kitchen"], ["page_view", "/furniture/sofas/sofa-001"],
    ["product_view", "SOFA-001"], ["add_to_cart", "SOFA-001"], ["whatsapp_click", ""],
  ];
  const bad = [
    ["page_view", "/admin"], ["page_view", "/interior/none"], ["page_view", "/interior/sofas"], ["page_view", "/furniture/beds/sofa-001"],
    ["page_view", "/furniture/sofas/sofa-001/x"], ["page_view", "/interior/"], ["page_view", 5], ["product_view", "SOFA-999"],
    ["other", ""], [null, null],
  ];
  for (const [event, item] of good) expect(await countEvent(db, event, item), `${event} ${item}`).toBe(true);
  for (const [event, item] of bad) expect(await countEvent(db, event, item), `${event} ${item}`).toBe(false);

  await db.prepare("INSERT INTO daily_counts VALUES (date('now', '+330 minutes', '-10 days'), 'visit', '', 5)").run();
  await db.prepare("INSERT INTO daily_counts VALUES (date('now', '+330 minutes', '-30 days'), 'visit', '', 50)").run();

  const stats = await readStats(db);
  expect(stats.today).toEqual({ visits: 1, pageViews: 4, addToCart: 1, whatsappClicks: 1 });
  expect(stats.last7.visits).toBe(1);
  expect(stats.last30.visits).toBe(6);
  expect(stats.days).toHaveLength(30);
  expect(stats.pages[0]).toEqual({ path: "/", views: 2 });
  expect(stats.products).toEqual([{ id: 1, name: "Green velvet sofa", tag: "SOFA-001", views: 1 }]);
});
