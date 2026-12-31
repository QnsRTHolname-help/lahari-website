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

test("a shared link shows the opening photo", async ({ page, request }) => {
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(new URL(image!).pathname)).status()).toBe(200);
});

test("the pieces join into the finished room while scrolling", async ({ page }) => {
  const story = page.getByTestId("room-story");
  const scrollStory = (part: number) =>
    story.evaluate((el, at) => {
      const track = el.closest("section")!;
      const top = track.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top + (track.offsetHeight - window.innerHeight) * at);
    }, part);

  await scrollStory(0.2);
  await expect(story.locator("> img")).toHaveCSS("opacity", "0");
  await expect(story.locator("> div")).toBeVisible();
  await scrollStory(1);
  await expect(story.locator("> img")).toHaveCSS("opacity", "1");
  await expect(story.locator("> div img").first()).toHaveCSS("opacity", "0");
});

test("with reduced motion the finished room shows without the pieces", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const story = page.getByTestId("room-story");
  await expect(story.locator("> img")).toHaveCSS("opacity", "1");
  await expect(story.locator("> div")).toBeHidden();
});
