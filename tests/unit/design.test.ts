import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const files = ["app", "components"].flatMap((dir) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".tsx") || name.endsWith(".ts"))
    .map((name) => join(dir, name))
    .filter((file) => !file.includes("(main)")),
);

const found = (pattern: RegExp) =>
  files.flatMap((file) => [...readFileSync(file, "utf8").matchAll(pattern)].map((match) => `${file}: ${match[0]}`));

describe("design system", () => {
  test("spacing stays on the 8 px grid", () => {
    // Tailwind's step is 4 px, so only even whole steps are multiples of 8.
    const odd = /(?<=[\s"'`:])-?(?:[pm][xytrblse]?|gap(?:-[xy])?|space-[xy]|top|left|right|bottom|inset|[wh]|size|min-[wh])-(?:\d*[13579]|\d+\.\d+)(?=[\s"'`])/g;
    expect(found(odd)).toEqual([]);
  });

  test("type uses the scale, not one-off sizes", () => {
    expect(found(/\b(?:text-(?:xs|sm|base|lg|xl|\dxl)|leading-[\w[\].]+)(?=[\s"'`])/g)).toEqual([]);
  });
});
