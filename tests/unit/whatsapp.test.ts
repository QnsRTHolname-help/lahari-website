import { describe, expect, test } from "vitest";
import { whatsappUrl } from "../../lib/whatsapp";

describe("whatsappUrl", () => {
  test("keeps digits only and encodes the message", () => {
    expect(whatsappUrl("+91 81238 08308", "Hi & hello?")).toBe("https://wa.me/918123808308?text=Hi%20%26%20hello%3F");
  });

  test("refuses something that is not a number", () => {
    expect(() => whatsappUrl("call us", "Hi")).toThrow();
  });
});
