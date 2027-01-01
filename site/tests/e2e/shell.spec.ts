import { expect, test, type Page } from "@playwright/test";

// Contrast of each visible run of text against the colour painted behind it, by WCAG 2.
// Text over a shape uses that shape's --fill. See-through layers are mixed over what is behind them;
// floating glass is mixed over black, the darkest photo it can cover.
async function textProblems(page: Page) {
  return page.evaluate(() => {
    const parse = (value: string) => {
      const [r, g, b, a = 1] = value.match(/[\d.]+/g)!.map(Number);
      return { rgb: [r, g, b], a };
    };
    const paint = document.createElement("span");
    document.body.appendChild(paint);
    const resolve = (value: string) => {
      paint.style.color = "";
      paint.style.color = value;
      return parse(getComputedStyle(paint).color);
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const behind = (start: Element) => {
      const glass: { rgb: number[]; a: number }[] = [];
      const over = (base: number[]) => glass.reduceRight((under, { rgb, a }) => rgb.map((c, i) => c * a + under[i] * (1 - a)), base);
      for (let el: Element | null = start; el; el = el.parentElement) {
        const fill = el.matches(".btn, .chip")
          ? getComputedStyle(el).getPropertyValue("--fill").trim()
          : "";
        for (const value of [fill, getComputedStyle(el).backgroundColor]) {
          if (!value) continue;
          const layer = resolve(value);
          if (layer.a === 1) return over(layer.rgb);
          glass.push(layer);
        }
        if (el.matches(".site-header, .menu, .badge")) return over([0, 0, 0]);
      }
      return over([255, 255, 255]);
    };

    const problems: string[] = [];
    let checked = 0;
    for (const el of document.querySelectorAll("body *")) {
      const words = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent!.trim()).join("");
      if (!words || !el.checkVisibility() || el.matches("script, style, .skip-link")) continue;
      checked++;
      const style = getComputedStyle(el);
      const [light, dark] = [luminance(parse(style.color).rgb), luminance(behind(el))].sort((a, b) => b - a);
      const ratio = (light + 0.05) / (dark + 0.05);
      if (ratio < 4.5) problems.push(`"${words}" contrast ${ratio.toFixed(2)}`);
      if (parseFloat(style.fontSize) < (el.closest("a[href='/']") ? 16 : 18)) problems.push(`"${words}" ${style.fontSize}`);
    }
    paint.remove();
    return { problems, checked };
  });
}

async function smallTargets(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("a, button")]
      .filter((el) => el.checkVisibility() && !el.matches(".skip-link, .card-link"))
      .map((el) => ({ name: el.textContent, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width < 48 || box.height < 48)
      .map(({ name, box }) => `${name} ${box.width}x${box.height}`),
  );
}

async function expectReadable(page: Page) {
  const { problems, checked } = await textProblems(page);
  expect(checked).toBeGreaterThan(5);
  expect(problems).toEqual([]);
  expect(await smallTargets(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

// The home page opens with its intro once per visit; home.spec.ts tests that.
test.beforeEach(({ page }) => page.addInitScript(() => sessionStorage.setItem("intro-seen", "1")));

test("the shell passes the contrast, text and tap-size rules", async ({ page }) => {
  await page.goto("/contact");
  await expectReadable(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectReadable(page);
});

for (const path of ["/furniture", "/furniture/products", "/furniture/sofas/sofa-001", "/cart"]) {
  test(`${path} passes the contrast, text and tap-size rules`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("lahari-cart", '[{"id":1,"quantity":2}]'));
    await page.goto(path);
    if (path === "/cart") await expect(page.getByTestId("cart-line")).toBeVisible();
    await expectReadable(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expectReadable(page);
  });
}

test("the menu opens, holds focus and closes", async ({ page }) => {
  await page.goto("/contact");
  const open = page.getByRole("button", { name: "Menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });

  await open.tap();
  await expect(menu.getByRole("link", { name: "Furniture" })).toBeVisible();
  await expectReadable(page);

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();

  await open.press("Enter");
  await menu.getByRole("link", { name: "Interior" }).tap();
  await expect(page).toHaveURL("/interior");
  await expect(menu).toBeHidden();
});

test("an open menu gives way to the desktop header", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: "Menu" }).tap();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("banner").getByRole("link", { name: "Contact" })).toBeVisible();
});

test("a missing page keeps the shell and leads home", async ({ page }) => {
  expect((await page.goto("/no-such-page"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page isn’t here");
  await page.getByRole("link", { name: "Go to the home page" }).tap();
  await expect(page).toHaveURL("/");
});

test("the header leaves on the way down and returns on the way up", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  // Scrolls again until the page's script is listening.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => new Promise(requestAnimationFrame));
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(header).not.toBeInViewport({ timeout: 600 });
  }).toPass();
  await page.evaluate(() => window.scrollTo(0, 700));
  await expect(header).toBeInViewport({ ratio: 1 });
});

for (const path of ["/services", "/contact"]) {
  test(`${path} passes the contrast, text and tap-size rules`, async ({ page }) => {
    await page.goto(path);
    if (path === "/services") await page.getByRole("button", { name: /Construction/ }).tap();
    await page.waitForTimeout(500); // the opening card and the first question fade in
    await expectReadable(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expectReadable(page);
  });
}

test("a group below the first screen reveals once it is scrolled to", async ({ page }) => {
  await page.goto("/");
  const group = page.locator("main ul[data-stagger]").first();
  await expect(group).toHaveAttribute("data-stagger", "wait");
  await group.locator("> *").first().scrollIntoViewIfNeeded();
  await expect(group).toHaveAttribute("data-stagger", "play");
  await expect(group.locator("> *").last()).toHaveCSS("opacity", "1");
});

test("with reduced motion, a group fades without moving", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services");
  await expect(page.locator("[data-stagger='play'] > *").first()).toHaveCSS("animation-name", "fade");
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("every group is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-stagger='wait']")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2 }).first()).toHaveCSS("opacity", "1");
  });
});
