import { expect, test, type Page } from "@playwright/test";

const count = (page: Page) => page.getByTestId("cart-count");
// Scrolls again until the page's script is listening and the header has hidden.
async function scrollDown(page: Page) {
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect(page.getByRole("banner")).not.toBeInViewport({ timeout: 600 });
  }).toPass();
}
const saveCart = (page: Page, cart: string) => page.addInitScript((value) => localStorage.setItem("lahari-cart", value), cart);

test("the landing page fills the screen, then leads to four categories", async ({ page }) => {
  await page.goto("/furniture");
  const intro = await page.getByTestId("intro").boundingBox();
  expect(intro!.y + intro!.height).toBeGreaterThanOrEqual(811);

  const cards = page.getByRole("region", { name: "Categories" }).getByRole("listitem");
  await expect(cards).toHaveCount(4);
  await page.getByRole("link", { name: "See categories" }).tap();
  await cards.filter({ hasText: "Beds" }).getByRole("link").tap();
  await expect(page).toHaveURL("/furniture/beds");
  await expect(page.getByTestId("product-card")).toHaveCount(2);
});

test("with reduced motion the landing page does not move", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/furniture");
  const moving = await page.evaluate(() =>
    document.getAnimations().flatMap((a) => (a.effect as KeyframeEffect).getKeyframes()).some((k) => "transform" in k),
  );
  expect(moving).toBe(false);
});

test("the category bar stays in view and marks the current page", async ({ page }) => {
  await page.goto("/furniture/products");
  const bar = page.getByRole("navigation", { name: "Furniture categories" });
  await expect(bar.getByRole("link")).toHaveText(["All Products", "Sofas", "Beds", "Dining Tables", "Chairs"]);
  await expect(page.getByTestId("product-card")).toHaveCount(8);

  await scrollDown(page);
  // The header hides on the way down, and the bar takes its place. On the way up the bar sits below it.
  const top = async () => (await bar.boundingBox())!.y;
  await expect.poll(top).toBeLessThan(20);
  expect(await top()).toBeGreaterThanOrEqual(0);
  await page.mouse.wheel(0, -200);
  // At rest: the 72 px header, then the bar's 8 px of space. A tap before that would land on a moving bar.
  await expect.poll(top).toBe(80);
  await bar.getByRole("link", { name: "Chairs" }).tap();
  await expect(page).toHaveURL("/furniture/chairs");
  await expect(bar.locator("[aria-current]")).toHaveText("Chairs");
});

test("cards show name, tag, price and a sample mark", async ({ page }) => {
  await page.goto("/furniture/sofas");
  const card = page.getByTestId("product-card").first();
  for (const text of ["Green velvet sofa", "SOFA-001", "₹42,000", "Sample"]) await expect(card).toContainText(text);
});

test("Add flies the photo to the cart, counts it, and the cart survives a refresh", async ({ page }) => {
  await page.goto("/furniture/sofas");
  await expect(count(page)).toBeHidden();
  const add = page.getByRole("button", { name: "Add Green velvet sofa to cart" });
  await add.tap();
  await expect(page.locator("[data-flying]")).toBeAttached();
  await expect(count(page)).toHaveText("1");
  await expect(page.locator("[data-flying]")).toHaveCount(0);
  await add.tap();
  await expect(count(page)).toHaveText("2");
  await page.reload();
  await expect(count(page)).toHaveText("2");
});

test("Add brings a hidden header back, so the photo lands on the cart", async ({ page }) => {
  await page.goto("/furniture/products");
  await scrollDown(page);
  const cart = page.getByRole("banner").getByRole("link", { name: /^Cart/ });
  await expect(cart).not.toBeInViewport();
  await page.locator("button:visible", { hasText: "Add" }).nth(3).tap();
  await expect(cart).toBeInViewport({ ratio: 1 });
  await expect(count(page)).toHaveText("1");
});

test("with reduced motion Add still counts, without the flight", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/furniture/sofas");
  await page.getByRole("button", { name: "Add Green velvet sofa to cart" }).tap();
  await expect(count(page)).toHaveText("1");
  await expect(page.locator("[data-flying]")).toHaveCount(0);
});

test("product detail has a gallery, description and price", async ({ page }) => {
  await page.goto("/furniture/sofas");
  await page.getByRole("link", { name: "Green velvet sofa" }).tap();
  await expect(page).toHaveURL("/furniture/sofas/sofa-001");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Green velvet sofa");
  await expect(page.getByText("Three-seat sofa in deep green velvet")).toBeVisible();
  await expect(page.getByText("₹42,000")).toBeVisible();

  await page.getByRole("button", { name: "Show photo 2" }).tap();
  await expect.poll(() => page.getByTestId("gallery").evaluate((bar) => bar.scrollLeft / bar.clientWidth)).toBe(1);
  await expect(page.getByRole("button", { name: "Show photo 2" })).toHaveAttribute("aria-current", "true");
});

test("wrong addresses", async ({ page }) => {
  expect((await page.goto("/furniture/garden"))?.status()).toBe(404);
  expect((await page.goto("/furniture/sofas/sofa-999"))?.status()).toBe(404);
  await page.goto("/furniture/beds/SOFA-001");
  await expect(page).toHaveURL("/furniture/sofas/sofa-001");
});

test("the cart changes quantities, removes, and orders on WhatsApp", async ({ page }) => {
  await page.goto("/furniture/products");
  await page.getByRole("button", { name: "Add Green velvet sofa to cart" }).tap();
  await page.getByRole("button", { name: "Add Wooden side chair to cart" }).tap();
  await page.getByRole("link", { name: "Cart, 2 items" }).tap();
  await expect(page.getByTestId("cart-line")).toHaveCount(2);

  await page.getByRole("button", { name: "One more Green velvet sofa" }).tap();
  await expect(page.getByTestId("cart-total")).toHaveText("₹88,500");
  const order = page.getByRole("link", { name: "Order / Enquiry" });
  const link = new URL((await order.getAttribute("href"))!);
  expect(link.host).toBe("wa.me");
  expect(link.searchParams.get("text")).toBe(
    "Hi, I am interested in these products:\n" +
      "1. Green velvet sofa (SOFA-001), quantity: 2, price: ₹42,000 each, ₹84,000\n" +
      "2. Wooden side chair (CHAIR-001), quantity: 1, price: ₹4,500\n" +
      "Total: ₹88,500",
  );

  await page.getByRole("button", { name: "Remove Green velvet sofa" }).tap();
  await expect(page.getByTestId("cart-total")).toHaveText("₹4,500");
  await page.getByRole("button", { name: "Remove Wooden side chair" }).tap();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
});

test("a product no longer on sale leaves the cart with a notice", async ({ page }) => {
  await saveCart(page, '[{"id":1,"quantity":1},{"id":9999,"quantity":1}]');
  await page.goto("/cart");
  await expect(page.getByText("One product is no longer available")).toBeVisible();
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
  await expect(count(page)).toHaveText("1");
});

test("a cart that cannot load keeps its products and offers another try", async ({ page }) => {
  await saveCart(page, '[{"id":1,"quantity":1}]');
  await page.route("**/api/products*", (route) => route.abort(), { times: 1 });
  await page.goto("/cart");
  await page.getByRole("button", { name: "Try again" }).tap();
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
});

test("the cart's product list refuses bad requests", async ({ request }) => {
  expect((await request.get("/api/products?ids=1;drop")).status()).toBe(400);
  expect((await request.get("/api/products")).status()).toBe(400);
});
