import { describe, expect, test } from "vitest";
import { contactMessage, fieldError, normalisePhone } from "../../lib/contact-form";

const interests = ["Construction", "Something else"];

describe("phone numbers", () => {
  test.each(["9000000000", "90000 00000", "+91 90000-00000", "919000000000", "09000000000"])(
    "reads %s as an Indian mobile", (typed) => expect(normalisePhone(typed)).toBe("+919000000000"),
  );

  test("keeps a foreign number that has its country code", () => {
    expect(normalisePhone("+44 7700 900123")).toBe("+447700900123");
  });

  test.each(["", "12345", "1234567890", "900000000", "90000000000", "+91 12345 67890", "call me", "9000000000x"])(
    "refuses %j", (typed) => expect(normalisePhone(typed)).toBeNull(),
  );
});

describe("each card", () => {
  test.each([
    ["name", "  "], ["name", "123"], ["name", "a".repeat(61)],
    ["phone", ""], ["phone", "12345"],
    ["interest", ""], ["interest", "Not offered"],
    ["message", " \n "], ["message", "a".repeat(501)],
  ] as const)("stops at %s: %j", (field, value) => {
    expect(fieldError(field, value, interests)).toEqual(expect.any(String));
  });

  test.each([
    ["name", "ಲಹರಿ"], ["phone", "90000 00000"], ["interest", "Construction"], ["message", "Need a wardrobe"],
  ] as const)("accepts %s: %j", (field, value) => {
    expect(fieldError(field, value, interests)).toBeNull();
  });
});

test("the WhatsApp message holds every answer, tidied", () => {
  expect(
    contactMessage("Hello from the site.", { name: " Asha ", phone: "90000 00000", interest: "Construction", message: "Two rooms & a hall\n" }),
  ).toBe(
    "Hello from the site.\nName: Asha\nPhone: +919000000000\nInterested in: Construction\nMessage: Two rooms & a hall",
  );
});
