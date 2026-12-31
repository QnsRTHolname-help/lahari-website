import { expect, test, type Page } from "@playwright/test";

const works = (page: Page) => page.locator("main button[aria-haspopup=dialog]");
const next = (page: Page) => page.getByRole("button", { name: "Next" }).click();

test("filters by room, and refresh and back keep the room", async ({ page }) => {
  await page.goto("/interior");
  const all = await works(page).count();
  expect(all).toBeGreaterThan(1);

  await page.getByRole("link", { name: "Kitchen" }).click();
  await expect(page).toHaveURL(/\/interior\/kitchen$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kitchen");
  await expect(works(page)).toHaveCount(1);

  await page.reload();
  await expect(works(page)).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Kitchen" })).toHaveAttribute("aria-current", "page");

  await page.getByRole("link", { name: "Bedroom" }).click();
  await expect(page).toHaveURL(/\/interior\/bedroom$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kitchen");
  await page.getByRole("link", { name: "All works" }).click();
  await expect(works(page)).toHaveCount(all);
});

test("an unknown room is a 404", async ({ page }) => {
  expect((await page.goto("/interior/not-a-room"))?.status()).toBe(404);
});

test("a work opens in a larger view and closes by keyboard", async ({ page }) => {
  await page.goto("/interior/kitchen");
  await works(page).first().focus();
  await page.keyboard.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Grey modular kitchen" });
  await expect(viewer.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(works(page).first()).toBeFocused();
});

test("the calculator ends in WhatsApp with the message, and survives a refresh", async ({ page }) => {
  await page.goto("/interior");
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await page.getByRole("radio", { name: "House" }).check();
  await next(page);
  await page.getByRole("checkbox", { name: "Bedroom" }).check();
  await page.getByRole("checkbox", { name: "Kitchen" }).check();
  await next(page);
  for (let i = 1; i < 4; i++) await page.getByRole("button", { name: "One room more" }).click();
  await next(page);

  const slider = page.getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "₹50,000");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "₹5,00,00,000");

  await page.reload();
  await expect(slider).toHaveAttribute("aria-valuetext", "₹5,00,00,000");
  await next(page);

  const href = await page.getByRole("link", { name: "Send on WhatsApp" }).getAttribute("href");
  const link = new URL(href!);
  expect(link.host).toBe("wa.me");
  expect(link.searchParams.get("text")).toBe(
    "Hi, I want interior work for my place. Place: House. Areas: Kitchen, Bedroom. Total rooms: 4. Budget: ₹5,00,00,000.",
  );
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(slider).toBeVisible();
});

test("controls are at least 48 px and nothing scrolls sideways", async ({ page }) => {
  await page.goto("/interior");
  const small = await page.locator("main a, main button, main label").evaluateAll((elements) =>
    elements.filter((e) => e.getBoundingClientRect().height < 48).map((e) => e.textContent));
  expect(small).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
