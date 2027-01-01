import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { buildMetadata, businessJsonLd, siteOrigin, sitemapEntries } from "../../lib/seo";
import { freshDatabase } from "./database";

const SITE = { name: "Lahari Furnitures and Interior", origin: "https://example.com" };

describe("siteOrigin", () => {
  test("uses the setting, else the visited address", () => {
    expect(siteOrigin("https://example.com/", "x.workers.dev")).toBe("https://example.com");
    expect(siteOrigin(null, "x.workers.dev")).toBe("https://x.workers.dev");
    expect(siteOrigin(null, "localhost:8787")).toBe("http://localhost:8787");
  });
});

describe("buildMetadata", () => {
  test("adds the site name, canonical address and share photo", () => {
    const found = buildMetadata(SITE, { title: "Sofas", description: "d", path: "/furniture/sofas", photo: "a-sofa" });
    expect(found.title).toEqual({ absolute: "Sofas | Lahari Furnitures and Interior" });
    expect(found.alternates?.canonical).toBe("https://example.com/furniture/sofas");
    expect(found.openGraph?.images).toEqual(["https://example.com/media/a-sofa-1600.webp"]);
    expect(found.robots).toBeUndefined();
  });

  test("can keep a page out of search results", () => {
    expect(buildMetadata(SITE, { title: "Cart", description: "d", path: "/cart", index: false }).robots).toEqual({
      index: false,
    });
  });
});

test("business metadata states only confirmed facts", () => {
  const empty = businessJsonLd(SITE, { phone: null, address: null });
  expect(Object.keys(empty).sort()).toEqual(["@context", "@id", "@type", "name", "url"]);
  const filled = businessJsonLd(SITE, { phone: { href: "tel:+919000000000", label: "+91 90000 00000" }, address: "1 Test Road,\nMangaluru 575001" });
  expect(filled).toMatchObject({ telephone: "+919000000000", address: { streetAddress: "1 Test Road, Mangaluru 575001", postalCode: "575001" } });
});

describe("sitemapEntries", () => {
  let database: Awaited<ReturnType<typeof freshDatabase>>;

  beforeAll(async () => {
    database = await freshDatabase();
  });

  afterAll(async () => {
    await database?.dispose();
  });

  test("lists pages and visible categories only", async () => {
    await database.db.prepare("UPDATE categories SET visible = 0 WHERE slug = 'sofas'").run();
    const urls = (await sitemapEntries(database.db, SITE.origin)).map((entry) => entry.url);
    expect(urls).toContain("https://example.com/");
    expect(urls).toContain("https://example.com/interior/kitchen");
    expect(urls).toContain("https://example.com/furniture/beds");
    expect(urls).toContain("https://example.com/furniture/beds/bed-001");
    expect(urls.some((url) => url.includes("/furniture/sofas"))).toBe(false);
    expect(urls.some((url) => /admin|cart/.test(url))).toBe(false);
  });
});
