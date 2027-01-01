import { expect, test } from "vitest";
import { getCloudflareContext } from "../../lib/vercel-bindings";

test("the Vercel stand-in reads both databases and the photos", async () => {
  const { env } = await getCloudflareContext();

  const name = await env.DB.prepare("SELECT value FROM settings WHERE key = ?1").bind("site_name").first<{ value: string }>();
  expect(name?.value).toBe("Lahari Furnitures and Interior");

  const [shown] = await env.SITE_DB.batch([env.SITE_DB.prepare("SELECT * FROM categories WHERE visible = ?").bind(true)]);
  expect(shown.results.length).toBeGreaterThan(0);

  expect(await env.MEDIA.get("photos/stock-kitchen-800.webp")).not.toBeNull();
  expect(await env.SITE_MEDIA.get("photos/missing-800.webp")).toBeNull();
});
