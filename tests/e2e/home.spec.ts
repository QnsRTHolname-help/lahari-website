import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("opens with the site name in the title and no sideways scroll", async ({ page }) => {
  await expect(page).toHaveTitle("Lahari Furnitures and Interior");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
});

test("links to four rooms and four furniture categories", async ({ page }) => {
  const hrefs = await page.locator("main li a").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual([
    "/interior/kitchen", "/interior/bedroom", "/interior/living-hall", "/interior/worship-area",
    "/furniture/sofas", "/furniture/beds", "/furniture/dining-tables", "/furniture/chairs",
  ]);
});

test("ends in a WhatsApp chat with the message ready", async ({ page }) => {
  const href = await page.locator('main a[href^="https://wa.me/"]').last().getAttribute("href");
  expect(new URL(href!).searchParams.get("text")).toContain("interior work and furniture");
});

test("photos come from storage", async ({ page, request }) => {
  const src = await page.locator("main img").first().getAttribute("src");
  const photo = await request.get(src!);
  expect(photo.status()).toBe(200);
  expect(photo.headers()["content-type"]).toBe("image/webp");
  expect((await request.get("/media/missing-800.webp")).status()).toBe(404);
});

test("with reduced motion the finished room shows without the pieces", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const story = page.getByTestId("room-story");
  await expect(story.locator("> img")).toHaveCSS("opacity", "1");
  await expect(story.locator("> div")).toBeHidden();
});
