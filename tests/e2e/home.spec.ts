import { expect, test, type Page } from "@playwright/test";

/** The intro has its own tests; the others start as a returning visitor. */
const skipIntro = (page: Page) => page.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));

/** Scrolls to a part (0 to 1) of a pinned section. */
async function scrollScene(page: Page, name: string, part: number) {
  await page.evaluate(
    ([name, part]) => {
      const section = document.querySelector<HTMLElement>(`section.${name}`)!;
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (section.offsetHeight - window.innerHeight) * Number(part), behavior: "instant" });
    },
    [name, part] as const,
  );
}

const playing = (page: Page) => expect(page.locator(".home")).toHaveAttribute("data-motion", "");

test.describe("intro", () => {
  const intro = (page: Page) => page.locator("dialog#intro");

  test("counts, opens, welcomes and asks, once per visit", async ({ page }) => {
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    await expect(intro(page).getByRole("button", { name: "Skip" })).toBeFocused();
    await expect(intro(page).locator(".intro-welcome")).toHaveText("Welcome to Lahari Furnitures and Interiors");
    await expect(intro(page).getByRole("heading", { name: "What are you interested in?" })).toBeVisible({ timeout: 8000 });
    await expect(intro(page).getByRole("link", { name: "Interior" })).toHaveAttribute("href", "/interior");
    await expect(intro(page).getByRole("link", { name: "Furniture" })).toHaveAttribute("href", "/furniture");
    await intro(page).getByRole("button", { name: "Both" }).tap();
    await expect(intro(page)).toBeHidden();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(intro(page)).toBeHidden();
  });

  test("Skip works from the start, even if the app's scripts never arrive", async ({ page }) => {
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/");
    await intro(page).getByRole("button", { name: "Skip" }).tap();
    await expect(intro(page)).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Escape closes it", async ({ page }) => {
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(intro(page)).toBeHidden();
  });

  test("Interior opens the interior page", async ({ page }) => {
    await page.goto("/");
    await intro(page).getByRole("link", { name: "Interior" }).tap();
    await expect(page).toHaveURL("/interior");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("is never shown", async ({ page }) => {
      await page.goto("/");
      await expect(intro(page)).toBeHidden();
    });
  });

  test("the two doors are closed first, then swing open", async ({ page }) => {
    await page.goto("/");
    const door = intro(page).locator(".intro-door-left");
    await expect(door).toBeVisible();
    await expect(intro(page).locator(".intro-handle")).toHaveCount(2);
    await expect(door).toHaveCSS("animation-name", "swing");
    await expect(door).toBeHidden({ timeout: 8000 });
  });

  test("shows and plays when the home page is reached from another page", async ({ page }) => {
    await page.goto("/interior");
    await page.getByRole("banner").getByRole("link", { name: /Lahari/i }).tap();
    await expect(intro(page)).toBeVisible();
    await intro(page).getByRole("button", { name: "Skip" }).tap();
    await playing(page);
  });
});

test.describe("on a device that asks for reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("everything still plays, with no buttons to turn it off", async ({ page }) => {
    await page.goto("/");
    const intro = page.locator("dialog#intro");
    await expect(intro.locator(".intro-door-left")).toHaveCSS("animation-name", "swing");
    await intro.getByRole("button", { name: "Skip" }).tap();
    await playing(page);
    await expect(page.locator("html")).toHaveClass(/lenis/);
    await expect(page.locator(".hero .stage")).toHaveCSS("position", "sticky");
    await expect(page.getByRole("button", { name: /animations|replay/i })).toHaveCount(0);
  });
});

test("works when the browser blocks site data", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    }),
  );
  await page.goto("/");
  await expect(page.locator(".home")).toHaveAttribute("data-motion", "");
  await page.getByRole("main").getByRole("link", { name: "See all work" }).evaluate((a: HTMLElement) => a.click());
  await expect(page).toHaveURL("/interior");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("story", () => {
  test.beforeEach(({ page }) => skipIntro(page));

  test("tells one idea per screen and links each category", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Lahari Furnitures and Interior");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Interior and furniture, one masterpiece of a home");
    await expect(page.locator("main h2")).toHaveText(["From an empty room to home", "Interiors", "Furniture", "Let's design your home"]);
    const hrefs = (name: string) =>
      page.getByRole("region", { name, exact: true }).getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    expect(await hrefs("Interiors")).toEqual([...["kitchen", "bedroom", "living-hall", "worship-area"].map((s) => `/interior/${s}`), "/interior"]);
    expect(await hrefs("Furniture")).toEqual(["sofas", "beds", "dining-tables", "chairs"].map((s) => `/furniture/${s}`));
    await expect(page.locator('img[fetchpriority="high"]')).toHaveCount(1);
  });

  test("the WhatsApp button carries the number and a message", async ({ page }) => {
    await page.goto("/");
    const href = await page.getByRole("link", { name: "Chat on WhatsApp" }).getAttribute("href");
    const url = new URL(href!);
    expect(url.origin + url.pathname).toBe("https://wa.me/918123808308");
    expect(url.searchParams.get("text")).toContain("design");
  });

  test("labels the room as an illustration", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("3D illustration", { exact: true })).toBeVisible();
  });

  test("scrolling lights the words and builds the room", async ({ page }) => {
    await page.goto("/");
    await playing(page);
    const lastWord = page.locator("[data-word]").last();
    await scrollScene(page, "statement", 0);
    await expect(lastWord).toHaveCSS("opacity", "0.14");
    await scrollScene(page, "statement", 1);
    await expect(lastWord).toHaveCSS("opacity", "1");

    const sofa = page.locator("[data-layer]").nth(4);
    await scrollScene(page, "room", 0);
    await expect(sofa).toHaveCSS("opacity", "0");
    await expect(page.locator("[data-caption]").first()).toHaveCSS("opacity", "1");
    await scrollScene(page, "room", 1);
    await expect(sofa).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-caption]").last()).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-caption]").first()).toHaveCSS("opacity", "0");
  });

  test("vertical scroll drives the gallery, and keyboard focus brings a card into view", async ({ page }) => {
    await page.goto("/");
    await playing(page);
    const last = page.locator(".gallery-card").last();
    await scrollScene(page, "gallery", 0);
    await expect(last).not.toBeInViewport();
    await scrollScene(page, "gallery", 1);
    await expect(last).toBeInViewport({ ratio: 0.9 });
    await scrollScene(page, "gallery", 0);
    await page.locator(".gallery-card").nth(2).focus();
    await page.keyboard.press("Tab");
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 0.9 });
  });

  test("a furniture card expands into its page, and coming back plays again", async ({ page }) => {
    await page.goto("/");
    await playing(page);
    await scrollScene(page, "gallery", 0);
    const left = await page.evaluate(() => window.scrollY);
    await page.locator(".gallery-card").first().tap();
    await expect(page).toHaveURL("/furniture/sofas");
    await expect(page.locator(".expand")).toHaveCount(0);
    await page.goBack();
    await playing(page);
    await expect.poll(() => page.evaluate((left) => Math.abs(window.scrollY - left), left)).toBeLessThan(4);
  });

  test("the top bar hides going down and returns going up", async ({ page }) => {
    await page.goto("/");
    await playing(page);
    const bar = page.locator(".home-bar");
    await scrollScene(page, "statement", 0.5);
    await expect(bar).toHaveAttribute("data-hidden", "");
    await scrollScene(page, "statement", 0.2);
    await expect(bar).not.toHaveAttribute("data-hidden");
  });

  test("cleans up when leaving for another page", async ({ page }) => {
    await page.goto("/");
    await playing(page);
    await expect(page.locator("html")).toHaveClass(/lenis/);
    await page.locator(".gallery-card").first().evaluate((a: HTMLElement) => a.click());
    await expect(page).toHaveURL("/furniture/sofas");
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("everything is readable and nothing is pinned", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(".home[data-motion]")).toHaveCount(0);
      for (const stage of await page.locator(".stage").all()) await expect(stage).not.toHaveCSS("position", "sticky");
      for (const item of await page.locator("[data-word], [data-caption], [data-layer]").all()) {
        await expect(item).toHaveCSS("opacity", "1");
      }
    });
  });

  test("home page meets the phone rules and its photos load", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => document.querySelectorAll("img").forEach((img) => (img.loading = "eager")));
    await expect
      .poll(() => page.evaluate(() => [...document.querySelectorAll("main img")].filter((img) => !(img as HTMLImageElement).naturalWidth).length))
      .toBe(0);

    const problems = await page.evaluate(() => {
      const found: string[] = [];
      if (document.documentElement.scrollWidth > window.innerWidth) found.push("page scrolls sideways");
      for (const el of document.querySelectorAll<HTMLElement>("a, button")) {
        const width = el.offsetWidth;
        if (width && (width < 48 || el.offsetHeight < 48)) found.push(`small target: ${el.textContent}`);
      }
      for (const el of document.querySelectorAll<HTMLElement>("body *:not(script, style)")) {
        const hasText = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim());
        if (hasText && el.getClientRects().length && parseFloat(getComputedStyle(el).fontSize) < 18) {
          found.push(`small text: ${el.textContent}`);
        }
      }
      return found;
    });
    expect(problems).toEqual([]);
  });
});

test.describe("site", () => {
  test.beforeEach(({ page }) => skipIntro(page));

test("menu opens and closes by keyboard and by tap", async ({ page }) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });

  await expect(async () => {
    await open.press("Enter");
    await expect(menu).toBeVisible({ timeout: 500 });
  }).toPass(); // the first press can land before hydration
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();

  await open.tap();
  await expect(menu.getByRole("link", { name: "Furniture" })).toBeVisible();
  await menu.getByRole("button", { name: "Close" }).tap();
  await expect(menu).toBeHidden();
});

test("a menu left open on a wider screen can still be closed", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/");
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(async () => {
    await page.getByRole("button", { name: "Menu" }).press("Enter");
    await expect(menu).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.setViewportSize({ width: 1180, height: 820 });
  await menu.getByRole("button", { name: "Close" }).tap();
  await expect(menu).toBeHidden();
});

test("an unbuilt page offers a way back", async ({ page }) => {
  expect((await page.goto("/services"))?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Back to home" })).toBeVisible();
});

test("photo route serves only resized photos", async ({ request }) => {
  const photo = await request.get("/media/photos/stock-kitchen-800.webp");
  expect(photo.status()).toBe(200);
  expect(photo.headers()["content-type"]).toBe("image/webp");
  const cached = await request.get("/media/photos/stock-kitchen-800.webp", {
    headers: { "if-none-match": photo.headers()["etag"] },
  });
  expect(cached.status()).toBe(304);

  for (const file of ["missing-800.webp", "stock-kitchen-900.webp", "..%2Fsecret-800.webp"]) {
    expect((await request.get(`/media/photos/${file}`)).status(), file).toBe(404);
  }
});
});
