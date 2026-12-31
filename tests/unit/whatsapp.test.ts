import { describe, expect, test } from "vitest";
import { whatsappLink } from "../../lib/whatsapp";

const message = "Hi, areas: Kitchen & Bedroom. Budget: ₹12,00,000.";

describe("WhatsApp link", () => {
  test("carries the exact message to the number", () => {
    const link = new URL(whatsappLink("910000000000", message));
    expect(link.origin + link.pathname).toBe("https://wa.me/910000000000");
    expect(link.searchParams.get("text")).toBe(message);
  });

  test.each([null, "", "PLACEHOLDER", "+91 00000 00000", "12345"])("has no recipient for %j", (number) => {
    expect(new URL(whatsappLink(number, "Hi")).pathname).toBe("/");
  });
});
