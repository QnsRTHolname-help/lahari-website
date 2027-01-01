import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { webpSize } from "../../lib/admin/uploads";

// Catches a new admin page or API that forgets the login check.
test("every admin API handler is made by adminRoute", () => {
  const files = globSync("app/(main)/admin/**/route.ts");
  expect(files.length).toBeGreaterThan(4);
  for (const file of files) {
    const exported = readFileSync(file, "utf8").match(/^export .*/gm) ?? [];
    expect(exported.length, file).toBeGreaterThan(0);
    for (const line of exported) expect(line, file).toMatch(/^export const [A-Z]+ = adminRoute\(/);
  }
});

test("every admin page starts with requireAdmin", () => {
  for (const file of globSync("app/(main)/admin/**/page.tsx")) {
    expect(readFileSync(file, "utf8"), file).toMatch(/export default async function \w+\([^)]*\)[^{]*\{\s*await requireAdmin\(\);/);
  }
});

test("reads the size of a WebP, and refuses other files", () => {
  const photo = new Uint8Array(readFileSync("site/media/photos/stock-kitchen-800.webp"));
  expect(webpSize(photo)?.width).toBe(800);
  expect(webpSize(photo.slice(0, 500))).toBeNull();
  expect(webpSize(new TextEncoder().encode("<svg onload=alert(1)>".padEnd(60)))).toBeNull();
});
