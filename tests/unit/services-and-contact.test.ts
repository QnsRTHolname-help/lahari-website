import { afterAll, beforeAll, expect, test } from "vitest";
import { parseMapUrl, parsePhone, readContactDetails } from "../../lib/contact-details";
import { listServices } from "../../lib/services";
import { freshDatabase } from "./database";

let database: Awaited<ReturnType<typeof freshDatabase>>;

beforeAll(async () => {
  database = await freshDatabase();
});

afterAll(async () => {
  await database?.dispose();
});

test("lists the four services in order, marked as samples", async () => {
  const services = await listServices(database.db);
  expect(services.map((s) => s.name)).toEqual(["Construction", "Interior design", "Custom furniture", "Renovation"]);
  expect(services.every((s) => s.isPlaceholder)).toBe(true);
});

test("leaves out a hidden service", async () => {
  await database.db.prepare("UPDATE services SET visible = 0 WHERE name = 'Renovation'").run();
  expect((await listServices(database.db)).map((s) => s.name)).not.toContain("Renovation");
});

test("gives the client's own phone, address and map link", async () => {
  await expect(readContactDetails(database.db)).resolves.toEqual({
    phone: { href: "tel:+918310084646", label: "+91 83100 84646" },
    address: "1st Floor, Smart City Complex, Thiruvail, Vamanjoor, Mangaluru, Karnataka 575028",
    mapUrl: expect.stringMatching(/^https:\/\/www\.google\.com\/maps\//),
  });
});

test.each(["PLACEHOLDER", ""])("gives no contact details when they are %j", async (value) => {
  await database.db.prepare("UPDATE settings SET value = ? WHERE key IN ('phone', 'address', 'map_url')").bind(value).run();
  await expect(readContactDetails(database.db)).resolves.toEqual({ phone: null, address: null, mapUrl: null });
});

test("refuses unsafe or malformed details", () => {
  expect(parsePhone("+91 00000 00000")).toBeNull();
  expect(parseMapUrl("javascript:alert(1)")).toBeNull();
  expect(parseMapUrl("https://maps.example/place")).toBe("https://maps.example/place");
});
