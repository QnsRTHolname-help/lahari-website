import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const css = readFileSync("app/(main)/globals.css", "utf8");

function luminance(token: string): number {
  const hex = css.match(new RegExp(`--color-${token}: #([0-9a-f]{6});`))?.[1];
  if (!hex) throw new Error(`No colour token: ${token}`);
  return luminanceOf(hex);
}

function luminanceOf(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  return ratio(luminance(a), luminance(b));
}

function ratio(a: number, b: number): number {
  const [dark, light] = [a, b].sort((x, y) => x - y);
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
  ["error", "cream"],
];

test("ink on floating glass is at least 4.5:1, even over a black photo", () => {
  const [r, g, b, alpha] = css.match(/--glass-float: rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/)!.slice(1).map(Number);
  const hex = [r, g, b].map((c) => Math.round(c * alpha).toString(16).padStart(2, "0")).join("");
  expect(ratio(luminanceOf(hex), luminance("ink"))).toBeGreaterThanOrEqual(4.5);
});

describe("colour tokens", () => {
  test.each(PAIRS)("%s on %s is at least 4.5:1", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
});
