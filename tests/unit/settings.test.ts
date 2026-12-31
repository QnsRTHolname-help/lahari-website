import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { getPlatformProxy, type PlatformProxy } from "wrangler";
import { readSetting } from "../../lib/settings";

// Runs against a throwaway in-memory D1 built from the real migrations.
let proxy: PlatformProxy<CloudflareEnv>;

beforeAll(async () => {
  proxy = await getPlatformProxy<CloudflareEnv>({ persist: false });
  for (const file of readdirSync("migrations").sort()) {
    const statements = readFileSync(`migrations/${file}`, "utf8").split(";");
    for (const sql of statements.map((s) => s.trim()).filter(Boolean)) {
      await proxy.env.DB.prepare(sql).run();
    }
  }
});

afterAll(async () => {
  await proxy?.dispose();
});

describe("readSetting", () => {
  test("returns the seeded site name", async () => {
    await expect(readSetting(proxy.env.DB, "site_name")).resolves.toBe("Lahari Furnitures and Interior");
  });

  test("returns null for a key that does not exist", async () => {
    await expect(readSetting(proxy.env.DB, "missing")).resolves.toBeNull();
  });

  test("treats SQL characters in the key as plain text", async () => {
    await expect(readSetting(proxy.env.DB, "' OR 1=1 --")).resolves.toBeNull();
  });
});
