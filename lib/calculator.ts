import { formatRupees } from "./money";

export const PLACES = ["House", "Office", "Other"] as const;
export type Place = (typeof PLACES)[number];

export const MIN_ROOMS = 1;
export const MAX_ROOMS = 50;

// Slider stops, ₹50,000 to ₹5,00,00,000. Each stop is 7% to 17% above the last, so the
// bar moves in proportion and every stop is a round amount.
const LADDER = [10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 25, 28, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90];
export const MIN_BUDGET = 50_000;
export const MAX_BUDGET = 5_00_00_000;
export const BUDGET_STOPS: readonly number[] = [1_000, 10_000, 1_00_000, 10_00_000]
  .flatMap((unit) => LADDER.map((n) => n * unit))
  .filter((amount) => amount >= MIN_BUDGET && amount <= MAX_BUDGET);

export const LAST_STEP = 4; // 0 place, 1 areas, 2 rooms, 3 budget, 4 contact

export type Answers = {
  step: number;
  place: Place | null;
  areas: string[]; // interior category slugs
  rooms: number;
  budget: number; // whole rupees, always one of BUDGET_STOPS
};

export type Area = { slug: string; name: string };

export const EMPTY_ANSWERS: Answers = { step: 0, place: null, areas: [], rooms: 1, budget: 5_00_000 };

export function canContinue(answers: Answers): boolean {
  if (answers.step === 0) return answers.place !== null;
  if (answers.step === 1) return answers.areas.length > 0;
  return answers.step < LAST_STEP;
}

function wholeNumberIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

// Reads what an earlier visit saved. Anything missing, damaged or no longer offered
// falls back to its default, and the visitor returns to the first unanswered question.
export function restoreAnswers(saved: string | null, areas: Area[]): Answers {
  let data: unknown;
  try {
    data = JSON.parse(saved ?? "null");
  } catch {
    return EMPTY_ANSWERS;
  }
  if (typeof data !== "object" || data === null) return EMPTY_ANSWERS;
  const found = data as Record<string, unknown>;
  const chosen = Array.isArray(found.areas) ? found.areas : [];

  const answers: Answers = {
    step: wholeNumberIn(found.step, 0, LAST_STEP) ? found.step : 0,
    place: PLACES.find((place) => place === found.place) ?? null,
    areas: areas.map((area) => area.slug).filter((slug) => chosen.includes(slug)),
    rooms: wholeNumberIn(found.rooms, MIN_ROOMS, MAX_ROOMS) ? found.rooms : EMPTY_ANSWERS.rooms,
    budget: BUDGET_STOPS.find((stop) => stop === found.budget) ?? EMPTY_ANSWERS.budget,
  };
  if (answers.place === null) answers.step = 0;
  else if (answers.areas.length === 0) answers.step = Math.min(answers.step, 1);
  return answers;
}

// "opening" is the budget_message setting, the first sentence.
export function enquiryMessage(answers: Answers, areas: Area[], opening: string): string {
  const names = areas.filter((area) => answers.areas.includes(area.slug)).map((area) => area.name);
  return (
    `${opening} Place: ${answers.place}. Areas: ${names.join(", ")}. ` +
    `Total rooms: ${answers.rooms}. Budget: ${formatRupees(answers.budget)}.`
  );
}
