import { expect, test, type Page } from "@playwright/test";

const rooms = (page: Page) => page.getByRole("navigation", { name: "Rooms" });
const works = (page: Page) => page.getByRole("main").locator(".works h2");
/** Buttons do nothing before hydration; Lenis starting shows the page is live. */
const open = async (page: Page, path = "/interior") => {
  await page.goto(path);
  await expect(page.locator("html")).toHaveClass(/lenis/);
};

test("filters by room, and back and refresh keep the room", async ({ page }) => {
  await open(page);
  await expect(works(page)).toHaveCount(6);
  await rooms(page).getByRole("link", { name: "Kitchen" }).tap();
  await expect(page).toHaveURL("/interior/kitchen");
  await expect(works(page)).toHaveText(["Grey modular kitchen"]);
  await expect(page).toHaveTitle(/^Kitchen/);
  await expect(rooms(page).getByRole("link", { name: "Kitchen" })).toHaveAttribute("aria-current", "page");

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(works(page)).toHaveText(["Grey modular kitchen"]);
  await rooms(page).getByRole("link", { name: "Living Room" }).tap();
  await expect(works(page)).toHaveText(["Light living room", "Family dining room"]);
  await page.goBack();
  await expect(page).toHaveURL("/interior/kitchen");
  await expect(works(page)).toHaveText(["Grey modular kitchen"]);
});

test("a room with no work says so, and old and unknown addresses are handled", async ({ page }) => {
  await open(page, "/interior/bathroom");
  await expect(page.getByRole("heading", { name: "No bathroom work to show yet" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "See all work" }).tap();
  await expect(works(page)).toHaveCount(6);
  await page.goto("/interior/dining-area");
  await expect(page).toHaveURL("/interior/living-hall");
  for (const path of ["/interior/garage", "/interior/kitchen/more"]) {
    expect((await page.goto(path))?.status(), path).toBe(404);
  }
});

test("the gallery swipes, takes arrow keys, closes and returns focus", async ({ page }) => {
  await open(page);
  const card = page.getByRole("link", { name: "Calm master bedroom" });
  await card.press("Enter");
  const view = page.getByRole("dialog");
  await expect(view).toHaveAccessibleName("Calm master bedroom");
  await expect(view.getByText("2 / 6")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(view.getByText("3 / 6")).toBeVisible();
  // The count changes halfway through the glide, so let it land before the next swipe.
  const slides = view.locator(".gallery-slides");
  await expect.poll(() => slides.evaluate((track) => track.scrollLeft / track.clientWidth)).toBe(2);
  await slides.evaluate((track) => track.scrollBy({ left: track.clientWidth }));
  await expect(view.getByText("4 / 6")).toBeVisible();
  await view.getByRole("button", { name: "Previous" }).tap();
  await expect(view.getByText("3 / 6")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(view).toBeHidden();
  await expect(card).toBeFocused();
  await card.tap();
  await view.getByRole("button", { name: "Close" }).tap();
  await expect(view).toBeHidden();
});

test("the planner validates, goes back, survives reload and writes the message", async ({ page }) => {
  await open(page);
  const planner = page.locator("#planner");
  const button = (name: string) => planner.getByRole("button", { name, exact: true });
  const question = planner.getByRole("heading", { level: 3 });

  await button("Next").tap();
  await expect(planner.getByRole("alert")).toHaveText("Choose a place to continue");
  await button("Apartment").tap();
  await button("Next").tap();
  await button("Next").tap();
  await expect(planner.getByRole("alert")).toHaveText("Choose at least one area");
  await button("Living Room").tap();
  await button("Kitchen").tap();
  await button("Next").tap();
  await button("One room more").tap();
  await button("One room more").tap();
  await button("One room fewer").tap();
  await button("Next").tap();

  const slider = planner.getByRole("slider");
  await expect(slider).toHaveAttribute("aria-valuetext", "₹5,00,000");
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "₹5,50,000");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "₹5,00,00,000");
  await slider.press("Home");
  await slider.press("ArrowRight");

  await page.reload();
  await expect(question).toHaveText("What is your budget?");
  await button("Back").tap();
  await expect(planner.locator("output")).toHaveText("2");
  await button("Next").tap();
  await button("See summary").tap();

  const href = await planner.getByRole("link", { name: "Contact us on WhatsApp" }).getAttribute("href");
  const url = new URL(href!);
  // The number is a setting: none until the client's is in the database.
  expect(url.origin + url.pathname).toMatch(/^https:\/\/wa\.me\/\d*$/);
  expect(url.searchParams.get("text")).toBe(
    "Hi, I want interior work for my place. Place: Apartment, Areas: Kitchen, Living Room, Rooms: 2, Budget: ₹1,00,000",
  );
});

test("the planner works when the browser blocks site data", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    }),
  );
  await open(page);
  await page.locator("#planner").getByRole("button", { name: "House" }).tap();
  await page.locator("#planner").getByRole("button", { name: "Next" }).tap();
  await expect(page.locator("#planner h3")).toHaveText("Which areas should we design?");
  expect(errors).toEqual([]);
});

test("meets the phone rules", async ({ page }) => {
  await open(page);
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) found.push("page scrolls sideways");
    for (const el of document.querySelectorAll<HTMLElement>("main :is(a, button, input)")) {
      // A card's link covers the whole card.
      const target = el.matches(".card-link") ? el.closest<HTMLElement>(".card")! : el;
      if (target.offsetWidth && (target.offsetWidth < 48 || target.offsetHeight < 48)) found.push(`small target: ${el.textContent}`);
    }
    for (const el of document.querySelectorAll<HTMLElement>("main *:not(script, style, noscript)")) {
      const hasText = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim());
      if (hasText && el.getClientRects().length && parseFloat(getComputedStyle(el).fontSize) < 18) found.push(`small text: ${el.textContent}`);
    }
    return found;
  });
  expect(problems).toEqual([]);
});

test.describe("on a device set to reduce motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  /** Every running animation that changes something other than opacity or colour. */
  const moving = (page: Page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
        .flatMap((frame) => Object.keys(frame))
        .filter((name) => /transform|translate|scale|rotate|clip|^top$/i.test(name)),
    );

  test("the page, gallery and planner only fade, and still work", async ({ page }) => {
    await page.goto("/interior");
    expect(await moving(page)).toEqual([]);
    const card = page.getByRole("link", { name: "Calm master bedroom" });
    const view = page.getByRole("dialog");
    await expect(async () => {
      await rooms(page).getByRole("link", { name: "Bedroom" }).tap();
      await expect(works(page)).toHaveCount(1, { timeout: 500 });
    }).toPass();
    expect(await moving(page)).toEqual([]);
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    await rooms(page).getByRole("link", { name: "All" }).tap();

    await card.tap();
    expect(await moving(page)).toEqual([]);
    await expect(view.getByText("2 / 6")).toBeVisible();
    await view.getByRole("button", { name: "Next" }).tap();
    await expect(view.getByText("3 / 6")).toBeVisible();
    await view.getByRole("button", { name: "Close" }).tap();

    const planner = page.locator("#planner");
    await planner.getByRole("button", { name: "House" }).tap();
    await planner.getByRole("button", { name: "Next" }).tap();
    expect(await moving(page)).toEqual([]);
    await expect(planner.getByRole("heading", { level: 3 })).toHaveText("Which areas should we design?");
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows every work, filters by link and offers WhatsApp", async ({ page }) => {
    await page.goto("/interior");
    for (const heading of await works(page).all()) await expect(heading).toBeVisible();
    await rooms(page).getByRole("link", { name: "Kitchen" }).click();
    await expect(works(page)).toHaveText(["Grey modular kitchen"]);
    await expect(page.getByRole("link", { name: "Grey modular kitchen" })).toHaveAttribute("href", /stock-kitchen-1600\.webp$/);
    await expect(page.getByRole("link", { name: "Contact us on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\d*\?text=/);
    await expect(page.getByRole("button", { name: "Next" })).toBeHidden();
  });
});
