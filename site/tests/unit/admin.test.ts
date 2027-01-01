import { describe, expect, test } from "vitest";
import { parsePhone, parsePrice, slugFrom } from "../../../app/(main)/admin/_lib/format";
import { checkContact, checkRecord } from "../../lib/admin/contract";

const sofa = {
  name: "Blue sofa",
  tag: "SOFA-900",
  categoryId: 7,
  price: 42000,
  description: "A sofa.",
  photos: ["stock-sofa-green"],
  visible: true,
};

describe("checks", () => {
  test("a complete product passes", () => {
    expect(checkRecord("products", sofa)).toEqual({});
  });

  test.each([
    ["tag", "sofa-900"],
    ["tag", "SOFA-9"],
    ["price", 0],
    ["price", 99.5],
    ["price", Number.NaN],
    ["photos", []],
    ["photos", ["../secret"]],
    ["photos", ["same", "same"]],
    ["name", "  "],
    ["categoryId", 0],
    ["visible", "yes"],
  ])("a product with %s %j is refused", (field, value) => {
    expect(Object.keys(checkRecord("products", { ...sofa, [field]: value }))).toEqual([field]);
  });

  test("a furniture category can't take the All Products address", () => {
    const category = { kind: "furniture", name: "Products", slug: "products", photo: "stock-kitchen", visible: true };
    expect(Object.keys(checkRecord("categories", category))).toEqual(["slug"]);
    expect(checkRecord("categories", { ...category, kind: "interior" })).toEqual({});
  });

  test("contact details may be empty but not wrong", () => {
    const empty = { siteName: "Lahari", whatsappNumber: null, phone: null, address: null, mapUrl: null };
    expect(checkContact(empty)).toEqual({});
    const wrong = { ...empty, whatsappNumber: "12", mapUrl: "javascript:alert(1)" };
    expect(Object.keys(checkContact(wrong))).toEqual(["whatsappNumber", "mapUrl"]);
  });
});

test("prices, phone numbers and addresses are read the way people type them", () => {
  expect(parsePrice("₹ 5,00,000")).toBe(500000);
  expect(parsePrice("42000.50")).toBeNaN();
  expect(parsePrice("")).toBeNaN();
  for (const typed of ["98765 43210", "+91 98765-43210", "098765 43210", "919876543210"]) {
    expect(parsePhone(typed)).toBe("919876543210");
  }
  expect(parsePhone(" ")).toBeNull();
  expect(slugFrom(" Sofas & Chairs! ")).toBe("sofas-chairs");
});
