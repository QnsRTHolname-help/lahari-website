import { expect, test } from "@playwright/test";

test("home page shows words read from D1", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rooms and furniture, made to fit together");
  await expect(page).toHaveTitle("Lahari Furnitures and Interior");

  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
});
