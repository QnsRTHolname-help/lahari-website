import { expect, test } from "@playwright/test";

test("a service opens in place and offers its own WhatsApp enquiry", async ({ page }) => {
  await page.goto("/services");
  const card = page.getByRole("main").getByRole("listitem").filter({ hasText: "Renovation" });
  const link = card.getByRole("link", { name: /WhatsApp/ });
  const panel = card.locator("[inert]");
  await expect(panel).toHaveCount(1); // closed content is out of reach

  await card.getByRole("button", { name: /Renovation/ }).press("Enter");
  await expect(card.getByRole("button")).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toHaveCount(0);
  const url = new URL((await link.getAttribute("href"))!);
  expect(url.hostname).toBe("wa.me");
  expect(url.searchParams.get("text")).toBe("Hi, I am interested in this service: Renovation.");
});

test("the contact form checks each card, keeps answers on Back and ends in WhatsApp", async ({ page, context }) => {
  await context.route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  const posted: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET" && !request.url().endsWith("/api/count")) posted.push(request.url()); });

  await page.goto("/contact");
  const next = page.getByRole("button", { name: "Next" });
  const alert = page.locator("#contact-error");

  await next.click();
  await expect(alert).toHaveText("Please enter your name.");
  const name = page.getByRole("textbox", { name: "What is your name?" });
  await expect(name).toBeFocused();
  await name.fill("Asha");
  await name.press("Enter");

  const phone = page.getByRole("textbox", { name: "What is your phone number?" });
  await expect(phone).toBeFocused();
  await phone.fill("12345");
  await next.click();
  await expect(alert).toContainText("Please check the number");
  await phone.fill("90000 00000");

  await page.getByRole("button", { name: "Back" }).click();
  await expect(name).toHaveValue("Asha");
  await next.click();
  await expect(phone).toHaveValue("90000 00000");
  await next.click();

  await next.click();
  await expect(alert).toHaveText("Please choose one.");
  await page.getByText("Custom furniture").click();
  await next.click();

  const send = page.getByRole("link", { name: "Send on WhatsApp" });
  await send.click();
  await expect(alert).toHaveText("Please write a short message.");
  expect(context.pages()).toHaveLength(1);

  await page.getByRole("textbox", { name: "What would you like to tell us?" }).fill("A wardrobe & a desk");
  const [chat] = await Promise.all([context.waitForEvent("page"), send.click()]);
  await chat.waitForLoadState();
  expect(new URL(chat.url()).searchParams.get("text")).toBe(
    "Hi, I would like to get in touch.\nName: Asha\nPhone: +919000000000\nInterested in: Custom furniture\nMessage: A wardrobe & a desk",
  );
  expect(posted).toEqual([]);
});

test("contact offers a call and shows the address with a map link", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByRole("main").getByRole("link", { name: "Chat on WhatsApp" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Call \+91/ })).toHaveAttribute("href", /^tel:\+91\d{10}$/);
  await expect(page.getByText("Vamanjoor, Mangaluru")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Google Maps" })).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\//);
});

for (const [path, title] of [["/services", "Services"], ["/contact", "Contact"]]) {
  test(`${path} has its title and fits a phone screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(`${title} | Lahari Furnitures and Interior`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
