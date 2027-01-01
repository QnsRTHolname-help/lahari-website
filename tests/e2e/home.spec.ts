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
  /** The closed doors are drawn and start to open. This browser draws 3D in software, so give it time. */
  const opening = async (page: Page) => {
    await expect(intro(page)).toHaveAttribute("data-phase", "open", { timeout: 10_000 });
    await expect(intro(page).locator("canvas")).toBeVisible();
  };

  test("counts, opens the doors, welcomes and gives way to the page, once per visit", async ({ page }) => {
    test.slow();
    const requests: string[] = [];
    const scripts: Promise<string>[] = [];
    page.on("request", (request) => requests.push(request.url()));
    page.on("response", (response) => response.url().endsWith(".js") && scripts.push(response.text().catch(() => "")));
    const three = async () => (await Promise.all(scripts)).some((text) => text.includes("WebGLRenderer"));
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    await expect(intro(page).getByRole("button", { name: "Skip" })).toBeFocused();
    await opening(page);
    await expect(intro(page).locator(".intro-count")).toHaveText("100%");
    await expect(intro(page)).toHaveAttribute("data-phase", "welcome", { timeout: 20_000 });
    await expect(intro(page).locator("canvas")).toBeVisible();
    await expect(intro(page).locator(".intro-welcome")).toHaveText("Welcome to Lahari Furnitures and Interiors");
    await expect(page.getByText("What are you interested in?")).toHaveCount(0);
    await expect(intro(page).getByRole("link")).toHaveCount(0);
    // Closes by itself.
    await expect(intro(page)).toHaveAttribute("data-phase", "leave", { timeout: 10_000 });
    await expect(intro(page)).toBeHidden();
    expect(await three()).toBe(true);
    // The same visit again: neither the model nor three.js is asked for.
    requests.length = scripts.length = 0;
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(intro(page)).toBeHidden();
    expect(requests.filter((url) => url.includes("/opening/"))).toEqual([]);
    expect(await three()).toBe(false);
  });

  test("goes on without the doors when the model does not arrive", async ({ page }) => {
    await page.route("**/opening/opening.glb", (route) => route.abort());
    await page.goto("/");
    await expect(intro(page)).toHaveAttribute("data-phase", "welcome", { timeout: 8000 });
    await expect(intro(page).locator("canvas")).toBeHidden();
    await expect(intro(page)).toBeHidden({ timeout: 8000 });
    await playing(page);
  });

  test("goes on when the graphics are lost halfway", async ({ page }) => {
    await page.goto("/");
    await opening(page);
    await intro(page)
      .locator("canvas")
      .evaluate((canvas: HTMLCanvasElement) => canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
    await expect(intro(page)).toHaveAttribute("data-phase", "welcome");
    await expect(intro(page).locator("canvas")).toBeHidden();
    await expect(intro(page)).toBeHidden({ timeout: 8000 });
  });

  test("going back during the doors leaves nothing running", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/interior");
    await page.getByRole("banner").getByRole("link", { name: /Lahari/i }).first().tap();
    await opening(page);
    await page.goBack();
    await expect(intro(page)).toHaveCount(0);
    await page.waitForTimeout(6000); // past every timer of the intro
    expect(errors).toEqual([]);
  });

  test("Skip in the middle of the doors stops everything", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await opening(page);
    await intro(page).getByRole("button", { name: "Skip" }).tap();
    await expect(intro(page)).toBeHidden();
    await expect(intro(page)).not.toHaveAttribute("data-phase");
    await page.waitForTimeout(1000);
    await expect(intro(page)).not.toHaveAttribute("data-phase");
    expect(errors).toEqual([]);
  });

  test("Skip works from the start, even if the app's scripts never arrive", async ({ page }) => {
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/");
    await intro(page).getByRole("button", { name: "Skip" }).tap();
    await expect(intro(page)).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Escape closes it, during the count and during the doors", async ({ page }) => {
    await page.goto("/");
    await expect(intro(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(intro(page)).toBeHidden();
    await page.evaluate(() => sessionStorage.removeItem("intro-seen"));
    await page.reload();
    await opening(page);
    await page.keyboard.press("Escape");
    await expect(intro(page)).toBeHidden();
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("is never shown", async ({ page }) => {
      await page.goto("/");
      await expect(intro(page)).toBeHidden();
    });
  });

  test("shows and plays when the home page is reached from another page", async ({ page }) => {
    await page.goto("/interior");
    await page.getByRole("banner").getByRole("link", { name: /Lahari/i }).first().tap();
    await expect(intro(page)).toBeVisible();
    await intro(page).getByRole("button", { name: "Skip" }).tap();
    await playing(page);
  });
});

test.describe("on a device that asks for reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the intro is a short fade, without the 3D opening", async ({ page }) => {
    const model: string[] = [];
    page.on("request", (request) => request.url().includes("/opening/") && model.push(request.url()));
    await page.goto("/");
    const intro = page.locator("dialog#intro");
    await expect(intro).toHaveAttribute("data-phase", "welcome");
    await expect(intro.locator("canvas")).toBeHidden();
    await expect(intro.locator(".intro-photo")).toHaveCSS("scale", "1");
    await expect(intro.locator(".intro-welcome")).toHaveText("Welcome to Lahari Furnitures and Interiors");
    await expect(intro).toBeHidden({ timeout: 8000 });
    expect(model).toEqual([]);
  });

  test("the page is complete, unpinned and scrolls by itself, with no buttons for it", async ({ page }) => {
    await skipIntro(page);
    await page.goto("/");
    await expect(page.locator(".gallery-card").last()).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    await expect(page.locator(".home[data-motion]")).toHaveCount(0);
    for (const stage of await page.locator(".stage").all()) await expect(stage).not.toHaveCSS("position", "sticky");
    for (const item of await page.locator("[data-word], [data-caption], [data-layer]").all()) await expect(item).toHaveCSS("opacity", "1");
    // Headings fade in where they stand.
    for (const heading of await page.locator("main h2").all()) {
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toHaveCSS("transform", "none");
      await expect(heading).toHaveCSS("opacity", "1");
    }
    await expect(page.getByRole("button", { name: /animation|replay/i })).toHaveCount(0);
    await page.locator(".gallery-card").first().tap();
    await expect(page).toHaveURL("/furniture/sofas");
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
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible() /* its words can be changed in the admin panel */;
    await expect(page.locator("main h2")).toHaveText(["From an empty room to home", "Interiors", "Furniture", "Let's design your home"]);
    const hrefs = (name: string) =>
      page.getByRole("region", { name, exact: true }).getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    expect(await hrefs("Interiors")).toEqual([...["kitchen", "bedroom", "living-hall", "worship-area"].map((s) => `/interior/${s}`), "/interior"]);
    expect(await hrefs("Furniture")).toEqual(["sofas", "beds", "dining-tables", "chairs"].map((s) => `/furniture/${s}`));
    await expect(page.locator('img[fetchpriority="high"]')).toHaveCount(1);
    await expect(page.locator('.hero img[fetchpriority="high"][loading="eager"]')).toHaveCount(1);
    await expect(page.getByRole("region").first().getByRole("link")).toHaveAttribute("href", "/interior#planner");
  });

  // The number itself is a setting in the database, so only its shape is checked here.
  test("the WhatsApp button carries a number and a message", async ({ page }) => {
    await page.goto("/");
    const href = await page.getByRole("main").getByRole("link", { name: "Chat on WhatsApp" }).getAttribute("href");
    const url = new URL(href!);
    expect(url.origin + url.pathname).toMatch(/^https:\/\/wa\.me\/91\d{10}$/);
    expect(url.searchParams.get("text")).toContain("design");
  });

test("photos come from storage", async ({ page, request }) => {
    await page.goto("/");
  const src = await page.locator("main img[srcset]").first().getAttribute("src");
  const photo = await request.get(src!);
  expect(photo.status()).toBe(200);
  expect(photo.headers()["content-type"]).toBe("image/webp");
  expect((await request.get("/media/missing-800.webp")).status()).toBe(404);
});

test("a shared link shows the opening photo", async ({ page, request }) => {
    await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(new URL(image!).pathname)).status()).toBe(200);
});

  test("labels the room as an illustration", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("3D illustration", { exact: true })).toBeVisible();
  });

  test("scrolling zooms the photo out, lights the words and builds the room", async ({ page }) => {
    await page.goto("/");
    await playing(page);
    const photo = page.locator(".hero .hero-photo");
    await expect(photo).toHaveCSS("transform", "matrix(1.3, 0, 0, 1.3, 0, 0)");
    await scrollScene(page, "hero", 1.5);
    await expect(page.locator(".hero .hero-words")).toBeHidden();

    const lastWord = page.locator("[data-word]").last();
    await scrollScene(page, "statement", 0);
    await expect(lastWord).toHaveCSS("opacity", "0.14");
    await scrollScene(page, "statement", 1);
    await expect(lastWord).toHaveCSS("opacity", "1");

    await expect(page.locator("[data-layer]")).toHaveCount(8);
    await expect(page.locator("[data-caption]")).toHaveCount(9);
    const sofa = page.locator("[data-layer]").nth(4);
    await scrollScene(page, "room", 0);
    await expect(sofa).toHaveCSS("opacity", "0");
    await expect(page.locator("[data-caption]").first()).toHaveCSS("opacity", "1");
    await scrollScene(page, "room", 1);
    await expect(sofa).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-caption]").last()).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-caption]").first()).toHaveCSS("opacity", "0");
  });

  test("the intro's photo lands exactly on the hero's", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.removeItem("intro-seen"));
    await page.route("**/opening/opening.glb", (route) => route.abort());
    await page.goto("/");
    await playing(page);
    await expect(page.locator("dialog#intro")).toHaveAttribute("data-phase", "welcome", { timeout: 8000 });
    const box = (selector: string) => page.locator(selector).evaluate((el) => JSON.stringify(el.getBoundingClientRect()));
    const hero = await box(".hero .hero-photo img");
    await expect.poll(() => box(".intro-photo img")).toBe(hero);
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
    // The cards rise in; a tap before they stand still makes Playwright nudge the page.
    await expect(page.locator(".gallery-track li").first()).toHaveCSS("opacity", "1");
    await expect(page.locator(".gallery-track li").first()).toHaveCSS("translate", "none");
    const left = await page.evaluate(() => window.scrollY);
    await page.locator(".gallery-card").first().tap();
    await expect(page.locator(".expand")).toHaveCSS("transform", "none");
    await expect(page).toHaveURL("/furniture/sofas");
    await expect(page.locator(".expand")).toHaveCount(0);
    await page.goBack();
    await playing(page);
    await expect.poll(() => page.evaluate((left) => Math.abs(window.scrollY - left), left)).toBeLessThan(4);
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
      for (const el of document.querySelectorAll<HTMLElement>("main *:not(script, style)")) {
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

