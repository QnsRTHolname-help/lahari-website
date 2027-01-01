import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { readSetting } from "../../lib/settings";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

describe("readSetting", () => {
  test("returns the seeded site name", async () => {
    await expect(readSetting(database.db, "site_name")).resolves.toBe("Lahari Furnitures and Interior");
  });

  test("returns null for a key that does not exist", async () => {
    await expect(readSetting(database.db, "missing")).resolves.toBeNull();
  });

  test("treats SQL characters in the key as plain text", async () => {
    await expect(readSetting(database.db, "' OR 1=1 --")).resolves.toBeNull();
  });
});
