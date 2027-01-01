import { expect, test, type Page } from "@playwright/test";

// Checks that apply to every public page. The list comes from the sitemap, so new pages are covered.
async function sitePaths(page: Page): Promise<string[]> {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
}

test("every page in the sitemap loads with its own title, description and address", async ({ page }) => {
  const titles = new Map<string, string>();
  for (const path of await sitePaths(page)) {
    const response = await page.request.get(path);
    expect.soft(response.status(), path).toBe(200);
    if (!response.ok()) continue;
    const html = await response.text();
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
    expect.soft(title, path).toContain("Lahari Furnitures and Interior");
    expect.soft(titles.get(title), `${path} repeats the title "${title}"`).toBeUndefined();
    titles.set(title, path);
    expect.soft(html, path).toMatch(/<meta name="description" content="[^"]{20,}/);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect.soft(canonical && new URL(canonical).pathname, path).toBe(path);
  }
});

test("nothing public names the admin address", async ({ page }) => {
  for (const path of [...(await sitePaths(page)), "/cart", "/robots.txt", "/sitemap.xml"]) {
    expect.soft(await (await page.request.get(path)).text(), path).not.toContain("/admin");
  }
});

test("every internal link and photo works", async ({ page }) => {
  const targets = new Map<string, string>();
  for (const path of await sitePaths(page)) {
    const html = await (await page.request.get(path)).text();
    const found = [...html.matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)].map(([, target]) => target);
    const sizes = [...html.matchAll(/srcSet="([^"]+)"/gi)].flatMap(([, set]) => set.split(", ").map((s) => s.split(" ")[0]));
    for (const target of [...found, ...sizes]) if (!targets.has(target)) targets.set(target, path);
  }
  await Promise.all(
    [...targets].map(async ([target, from]) => {
      const response = await page.request.get(target, { maxRedirects: 0 });
      expect.soft(response.status(), `${target}, linked from ${from}`).toBe(200);
    }),
  );
});

test("pages fit a small phone, with large tap targets and no layout jumps", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(() => {
    Object.assign(window, { jumps: 0 });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entry.hadRecentInput) (window as unknown as { jumps: number }).jumps += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  for (const path of [...(await sitePaths(page)), "/cart"]) {
    await page.goto(path);
    const found = await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((done) => setTimeout(done, 60));
      }
      const small = [...document.querySelectorAll("a, button, input, select, textarea, summary")]
        .filter((el) => el.checkVisibility() && !el.matches(".skip-link, .card-link, [type=hidden]"))
        .map((el) => ({ name: el.textContent || el.getAttribute("name"), el }))
        // A tick box or choice is tapped through its label.
        .map(({ name, el }) => ({ name, box: ((el.matches("[type=radio], [type=checkbox]") && el.closest("label")) || el).getBoundingClientRect() }))
        // Half a pixel of slack, because a sticky bar can sit between two pixels.
        .filter(({ box }) => box.width < 47.5 || box.height < 47.5)
        .map(({ name, box }) => `${name} ${Math.round(box.width)}x${Math.round(box.height)}`);
      return {
        small,
        tooWide: document.documentElement.scrollWidth > window.innerWidth,
        jumps: (window as unknown as { jumps: number }).jumps,
        headings: document.querySelectorAll("h1").length,
      };
    });
    expect.soft(found.small, path).toEqual([]);
    expect.soft(found.tooWide, `${path} scrolls sideways`).toBe(false);
    expect.soft(found.jumps, `${path} layout shift`).toBeLessThan(0.05);
    expect.soft(found.headings, `${path} h1 count`).toBe(1);
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing slides, scales or turns", async ({ page }) => {
    // Not the home page: the client wants its animations on for everyone (docs/plan.md).
    for (const path of [...(await sitePaths(page)).filter((path) => path !== "/"), "/cart"]) {
      await page.goto(path);
      const moving = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => (a.effect as KeyframeEffect).getKeyframes().some((k) => "transform" in k || "translate" in k || "scale" in k || "rotate" in k))
          .map((a) => (a as CSSAnimation).animationName ?? "transition"),
      );
      expect.soft(moving, path).toEqual([]);
    }
  });
});
