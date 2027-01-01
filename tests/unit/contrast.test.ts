import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const css = readFileSync("app/globals.css", "utf8");

function luminance(token: string, sheet = css): number {
  const hex = sheet.match(new RegExp(`--color-${token}: #([0-9a-f]{6});`))?.[1];
  if (!hex) throw new Error(`No colour token: ${token}`);
  const [r, g, b] = [0, 2, 4].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string, sheet = css): number {
  const [dark, light] = [luminance(a, sheet), luminance(b, sheet)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

// Every text and background pair the components use.
const PAIRS = [
  ["ink", "cream"],
  ["ink", "linen"],
  ["ink", "sand"],
  ["cocoa", "cream"],
  ["cocoa", "linen"],
  ["clay", "cream"],
  ["cream", "clay"],
  ["cream", "clay-deep"],
  ["cream", "ink"],
  ["sand", "ink"],
];

describe("colour tokens", () => {
  test.each(PAIRS)("%s on %s is at least 4.5:1", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
});

const home = readFileSync("app/(home)/home.css", "utf8");

describe("home page colour tokens", () => {
  test.each(PAIRS)("%s on %s is at least 4.5:1", (text, background) => {
    expect(contrast(text, background, home)).toBeGreaterThanOrEqual(4.5);
  });
});
