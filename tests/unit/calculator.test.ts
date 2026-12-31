import { describe, expect, test } from "vitest";
import {
  BUDGET_STOPS, EMPTY_ANSWERS, canContinue, enquiryMessage, restoreAnswers, type Answers,
} from "../../lib/calculator";
import { formatRupees } from "../../lib/money";

const areas = [
  { slug: "kitchen", name: "Kitchen" },
  { slug: "bedroom", name: "Bedroom" },
  { slug: "living-hall", name: "Living Hall" },
];
const complete: Answers = { step: 4, place: "House", areas: ["bedroom", "kitchen"], rooms: 4, budget: 12_00_000 };
const message = "Hi, I want interior work for my place. Place: House. Areas: Kitchen, Bedroom. Total rooms: 4. Budget: ₹12,00,000.";

describe("budget slider", () => {
  test("runs from ₹50,000 to ₹5,00,00,000", () => {
    expect(formatRupees(BUDGET_STOPS[0])).toBe("₹50,000");
    expect(formatRupees(BUDGET_STOPS[BUDGET_STOPS.length - 1])).toBe("₹5,00,00,000");
  });

  test("moves in proportional steps", () => {
    for (let i = 1; i < BUDGET_STOPS.length; i++) {
      const ratio = BUDGET_STOPS[i] / BUDGET_STOPS[i - 1];
      expect(ratio).toBeGreaterThan(1.05);
      expect(ratio).toBeLessThan(1.2);
    }
  });

  test("starts on one of its own stops", () => {
    expect(BUDGET_STOPS).toContain(EMPTY_ANSWERS.budget);
  });
});

const opening = "Hi, I want interior work for my place.";

describe("message", () => {
  test("matches the plan", () => {
    expect(enquiryMessage(complete, areas, opening)).toBe(message);
  });

  test.each([[50_000, "₹50,000."], [5_00_00_000, "₹5,00,00,000."]])("ends with a budget of %i", (budget, end) => {
    expect(enquiryMessage({ ...complete, budget }, areas, opening).endsWith(`Budget: ${end}`)).toBe(true);
  });
});

describe("saved answers", () => {
  test("survive a refresh", () => {
    const saved: Answers = { ...complete, areas: ["kitchen", "bedroom"] };
    expect(restoreAnswers(JSON.stringify(saved), areas)).toEqual(saved);
  });

  test.each([null, "", "{", "null", "[]", "7"])("start fresh from %j", (saved) => {
    expect(restoreAnswers(saved, areas)).toEqual(EMPTY_ANSWERS);
  });

  test("replace damaged values with defaults", () => {
    const damaged = { step: 3, place: "House", areas: ["kitchen"], rooms: -2, budget: 7 };
    expect(restoreAnswers(JSON.stringify(damaged), areas)).toEqual({
      ...EMPTY_ANSWERS, step: 3, place: "House", areas: ["kitchen"],
    });
  });

  test("return to the areas question when the only chosen area is gone", () => {
    expect(restoreAnswers(JSON.stringify({ ...complete, areas: ["garden"] }), areas)).toMatchObject({ step: 1, areas: [] });
  });
});

test("each question needs an answer before the next", () => {
  expect(canContinue(EMPTY_ANSWERS)).toBe(false);
  expect(canContinue({ ...EMPTY_ANSWERS, place: "Office" })).toBe(true);
  expect(canContinue({ ...complete, step: 1, areas: [] })).toBe(false);
  expect(canContinue({ ...complete, step: 3 })).toBe(true);
  expect(canContinue(complete)).toBe(false);
});
