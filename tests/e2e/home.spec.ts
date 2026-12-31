import { expect, test } from "@playwright/test";

test("starter page shows the site name read from D1", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lahari Furnitures and Interior");
  await expect(page).toHaveTitle("Lahari Furnitures and Interior");

  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
});
