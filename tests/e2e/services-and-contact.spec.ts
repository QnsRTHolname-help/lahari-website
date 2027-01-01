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
  page.on("request", (request) => { if (request.method() !== "GET") posted.push(request.postData() ?? ""); });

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
  // Visits and WhatsApp taps are counted, but nothing typed is sent.
  expect(posted.filter((body) => /asha|90000|wardrobe|custom furniture/i.test(body))).toEqual([]);
});

test("contact shows the client's number, address and map", async ({ page }) => {
  await page.route("https://www.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "Map" }));
  await page.goto("/contact");
  const main = page.getByRole("main");
  const address = "1st Floor, Smart City Complex, Thiruvail, Vamanjoor, Mangaluru, Karnataka 575028";
  await expect(main.getByRole("link", { name: "Chat on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/918310084646\?/);
  await expect(main.getByRole("link", { name: "Call +91 83100 84646" })).toHaveAttribute("href", "tel:+918310084646");
  await expect(main.getByText(address)).toBeVisible();
  await expect(main.getByTitle("Map of our address")).toHaveAttribute("src", new RegExp(encodeURIComponent(address)));
  await expect(main.getByRole("link", { name: "Open in Google Maps" })).toBeVisible();
});

for (const [path, title] of [["/services", "Services"], ["/contact", "Contact"]]) {
  test(`${path} has its title and fits a phone screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(`${title} | Lahari Furnitures and Interior`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
