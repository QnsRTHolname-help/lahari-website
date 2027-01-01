import { formatRupees } from "./money";

export const BUDGET_MIN = 50_000;
export const BUDGET_MAX = 50_000_000;
/** Slider positions run from 0 to this. */
export const SLIDER_END = 1000;
export const ROOMS_MAX = 20;
export const STEPS = ["place", "areas", "rooms", "budget"] as const;

export type Answers = { step: number; place: string; areas: string[]; rooms: number; budget: number };
export const EMPTY: Answers = { step: 0, place: "", areas: [], rooms: 1, budget: 500_000 };

const stepAt = (amount: number) => (amount < 1_000_000 ? 50_000 : amount < 5_000_000 ? 100_000 : 500_000);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Logarithmic, so half the slider is spent below about 16 lakh. */
export function budgetAt(position: number): number {
  const amount = BUDGET_MIN * (BUDGET_MAX / BUDGET_MIN) ** (clamp(position, 0, SLIDER_END) / SLIDER_END);
  return clamp(Math.round(amount / stepAt(amount)) * stepAt(amount), BUDGET_MIN, BUDGET_MAX);
}

export function positionOf(budget: number): number {
  return Math.round((Math.log(budget / BUDGET_MIN) / Math.log(BUDGET_MAX / BUDGET_MIN)) * SLIDER_END);
}

/** One rounding step up or down, for the arrow keys. */
export function nudge(budget: number, direction: 1 | -1): number {
  const size = stepAt(direction > 0 ? budget : budget - 1);
  return clamp(budget + direction * size, BUDGET_MIN, BUDGET_MAX);
}

export function plannerMessage(greeting: string, { place, areas, rooms, budget }: Answers): string {
  return `${greeting} Place: ${place}, Areas: ${areas.join(", ")}, Rooms: ${rooms}, Budget: ${formatRupees(budget)}`;
}

/** Saved answers are untrusted: anything that no longer fits the data is dropped, and the step goes back to it. */
export function restore(saved: string | null, places: { name: string; areas: string[] }[]): Answers {
  let value: Partial<Answers>;
  try {
    value = JSON.parse(saved ?? "") ?? {};
  } catch {
    return EMPTY;
  }
  const place = places.find((item) => item.name === value.place);
  const areas = place && Array.isArray(value.areas) ? place.areas.filter((area) => value.areas!.includes(area)) : [];
  const whole = (n: unknown, fallback: number) => (typeof n === "number" && Number.isInteger(n) ? n : fallback);
  const furthest = !place ? 0 : !areas.length ? 1 : STEPS.length;
  return {
    step: clamp(whole(value.step, 0), 0, furthest),
    place: place?.name ?? "",
    areas,
    rooms: clamp(whole(value.rooms, EMPTY.rooms), 1, ROOMS_MAX),
    budget: clamp(whole(value.budget, EMPTY.budget), BUDGET_MIN, BUDGET_MAX),
  };
}
