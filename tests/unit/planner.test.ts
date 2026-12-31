import { describe, expect, test } from "vitest";
import { plannerPlaces } from "../../lib/interior";
import { formatRupees } from "../../lib/money";
import { BUDGET_MAX, BUDGET_MIN, EMPTY, SLIDER_END, budgetAt, nudge, plannerMessage, positionOf, restore } from "../../lib/planner";
import { fieldsOf, type PageContent } from "../../lib/page-content";
import { whatsappLink } from "../../lib/whatsapp";

const text = Object.fromEntries(fieldsOf("interior").map(({ key, fallback }) => [key, fallback])) as PageContent<"interior">;
const places = plannerPlaces(text);
const greeting = text.budget_message;

describe("budget slider", () => {
  test("runs from 50,000 to 5 crore and never goes down", () => {
    expect(budgetAt(0)).toBe(BUDGET_MIN);
    expect(budgetAt(SLIDER_END)).toBe(BUDGET_MAX);
    const all = Array.from({ length: SLIDER_END + 1 }, (_, i) => budgetAt(i));
    expect(all).toEqual([...all].sort((a, b) => a - b));
  });

  test("is logarithmic, and rounds to 50k, 1L or 5L", () => {
    expect(budgetAt(SLIDER_END / 2)).toBe(1_600_000);
    expect(budgetAt(100)).toBe(100_000);
    for (let i = 0; i <= SLIDER_END; i++) {
      const amount = budgetAt(i);
      expect(amount % (amount < 1_000_000 ? 50_000 : amount < 5_000_000 ? 100_000 : 500_000), String(amount)).toBe(0);
      expect(budgetAt(positionOf(amount))).toBe(amount);
    }
  });

  test("arrow keys move one step and stop at the ends", () => {
    expect(nudge(BUDGET_MIN, 1)).toBe(100_000);
    expect(nudge(1_000_000, -1)).toBe(950_000);
    expect(nudge(1_000_000, 1)).toBe(1_100_000);
    expect(nudge(BUDGET_MIN, -1)).toBe(BUDGET_MIN);
    expect(nudge(BUDGET_MAX, 1)).toBe(BUDGET_MAX);
  });
});

describe("Indian number format", () => {
  test.each([
    [50_000, "₹50,000"],
    [500_000, "₹5,00,000"],
    [50_000_000, "₹5,00,00,000"],
  ])("%i is %s", (amount, text) => {
    expect(formatRupees(amount)).toBe(text);
  });
});

describe("WhatsApp message", () => {
  const answers = { step: 4, place: "House", areas: ["Kitchen", "Living Room"], rooms: 3, budget: 1_500_000 };

  test("carries every answer and survives URL encoding", () => {
    const message = plannerMessage(greeting, answers);
    expect(message).toBe("Hi, I want interior work for my place. Place: House, Areas: Kitchen, Living Room, Rooms: 3, Budget: ₹15,00,000");
    expect(new URL(whatsappLink("918123808308", message)).searchParams.get("text")).toBe(message);
  });
});

describe("saved answers", () => {
  test("come back as they were", () => {
    const answers = { step: 3, place: "Office", areas: ["Cabin"], rooms: 4, budget: 900_000 };
    expect(restore(JSON.stringify(answers), places)).toEqual(answers);
  });

  test("that are broken or out of range are made safe", () => {
    for (const bad of [null, "", "not json", "null", "7"]) expect(restore(bad, places)).toEqual(EMPTY);
    const odd = { step: 9, place: "Shop", areas: ["Cabin"], rooms: -2, budget: 1e12 };
    expect(restore(JSON.stringify(odd), places)).toEqual({ step: 1, place: "Shop", areas: [], rooms: 1, budget: BUDGET_MAX });
  });
});

test("areas come from the admin's comma-separated list, without blanks or repeats", () => {
  const [house] = plannerPlaces({ ...text, budget_house_areas: " Kitchen, ,Pooja Room,Kitchen\nStore" });
  expect(house).toEqual({ name: "House", areas: ["Kitchen", "Pooja Room", "Store"] });
});
