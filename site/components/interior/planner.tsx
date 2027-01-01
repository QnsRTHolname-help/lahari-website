"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import type { Place } from "../../lib/interior";
import { formatRupees } from "../../lib/money";
import type { PageContent } from "../../lib/page-content";
import {
  BUDGET_MAX, BUDGET_MIN, EMPTY, ROOMS_MAX, SLIDER_END, STEPS,
  budgetAt, nudge, plannerMessage, positionOf, restore, type Answers,
} from "../../lib/planner";
import { whatsappLink } from "../../lib/whatsapp";

// The answers live in localStorage. If the browser blocks it, they last as long as the page.
const KEY = "interior-planner";
let memory: string | null = null;
const listeners = new Set<() => void>();

function subscribe(change: () => void) {
  listeners.add(change);
  return () => listeners.delete(change);
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(answers: Answers) {
  memory = JSON.stringify(answers);
  try {
    localStorage.setItem(KEY, memory);
  } catch {}
  listeners.forEach((change) => change());
}

type Props = { text: PageContent<"interior">; places: Place[]; number: string | null };

export function Planner({ text, places, number }: Props) {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const answers = useMemo(() => (saved === null ? EMPTY : restore(saved, places)), [saved, places]);
  const { step, place, areas, rooms, budget } = answers;
  const [error, setError] = useState("");
  const [back, setBack] = useState(false);
  // The thumb stays under the finger; the amount beside it is rounded.
  const [dragged, setDragged] = useState(0);
  const position = budgetAt(dragged) === budget ? dragged : positionOf(budget);
  const moved = useRef(false);
  const name = STEPS[step];
  const questions = {
    place: text.budget_place_question,
    areas: text.budget_areas_question,
    rooms: text.budget_rooms_question,
    budget: text.budget_amount_question,
  };

  const set = (change: Partial<Answers>) => {
    setError("");
    write({ ...answers, ...change });
  };
  const go = (to: number) => {
    moved.current = true;
    setBack(to < step);
    set({ step: to });
  };
  const next = () => {
    if (name === "place" && !place) return setError("Choose a place to continue");
    if (name === "areas" && !areas.length) return setError("Choose at least one area");
    go(step + 1);
  };
  // Move focus to the new question, but never on first load.
  const focus = (heading: HTMLHeadingElement | null) => {
    if (!heading || !moved.current) return;
    moved.current = false;
    heading.focus();
  };

  const onSliderKey = (event: KeyboardEvent) => {
    const direction = ["ArrowRight", "ArrowUp"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowDown"].includes(event.key) ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    set({ budget: nudge(budget, direction) });
  };

  const options = places.find((item) => item.name === place)?.areas ?? [];
  const summary = [
    ["Place", place],
    ["Areas", areas.join(", ")],
    ["Rooms", String(rooms)],
    ["Budget", formatRupees(budget)],
  ];
  const count = `Question ${step + 1} of ${STEPS.length}`;

  return (
    <section id="planner" className="page section grid-12 planner gap-y-6" aria-labelledby="planner-title">
      <h2 id="planner-title" className="col-span-full text-heading lg:col-span-4 lg:text-display" data-rise>
        {text.budget_title}
      </h2>
      <div className="planner-panel col-span-full lg:col-span-8">
        <noscript>
          <style>{".planner-app { display: none }"}</style>
          <a href={whatsappLink(number, text.budget_message)} className="btn btn-whatsapp btn-large w-full">
            {text.budget_button}
          </a>
        </noscript>
        <div className="planner-app">
          <div
            className="planner-progress"
            role="progressbar"
            aria-label={text.budget_title}
            aria-valuemin={0}
            aria-valuemax={STEPS.length}
            aria-valuenow={step}
          >
            <span style={{ transform: `scaleX(${Math.min(1, (step + 1) / STEPS.length)})` }} />
          </div>
          <p className="mt-2 text-cocoa">{name ? count : "Summary"}</p>

          <div key={step} className="planner-screen" style={{ "--from": back ? "-2rem" : "2rem" } as CSSProperties}>
            <h3 ref={focus} tabIndex={-1} className="text-heading">
              {name ? questions[name] : text.budget_ready_title}
            </h3>

            {name === "place" && (
              <div className="choices" role="group" aria-label={questions.place}>
                {places.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className="chip choice"
                    aria-pressed={place === item.name}
                    // Areas belong to a place, so a new place starts them again.
                    onClick={() => set(item.name === place ? {} : { place: item.name, areas: [] })}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}

            {name === "areas" && (
              <>
                <p className="mt-2 text-cocoa">Choose one or more</p>
                <div className="choices" role="group" aria-label={questions.areas}>
                  {options.map((area) => (
                    <button
                      key={area}
                      type="button"
                      className="chip choice"
                      aria-pressed={areas.includes(area)}
                      onClick={() => set({ areas: areas.includes(area) ? areas.filter((a) => a !== area) : options.filter((a) => a === area || areas.includes(a)) })}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </>
            )}

            {name === "rooms" && (
              <div className="counter">
                <button type="button" className="btn btn-secondary" aria-label="One room fewer" aria-disabled={rooms <= 1} onClick={() => set({ rooms: Math.max(1, rooms - 1) })}>
                  −
                </button>
                <output aria-live="polite">{rooms}</output>
                <button type="button" className="btn btn-secondary" aria-label="One room more" aria-disabled={rooms >= ROOMS_MAX} onClick={() => set({ rooms: Math.min(ROOMS_MAX, rooms + 1) })}>
                  +
                </button>
              </div>
            )}

            {name === "budget" && (
              <div className="budget">
                <output htmlFor="budget">{formatRupees(budget)}</output>
                <input
                  id="budget"
                  type="range"
                  min={0}
                  max={SLIDER_END}
                  value={position}
                  aria-label={questions.budget}
                  aria-valuetext={formatRupees(budget)}
                  onKeyDown={onSliderKey}
                  onChange={(event) => {
                    const at = Number(event.target.value);
                    setDragged(at);
                    set({ budget: budgetAt(at) });
                  }}
                />
                <p className="flex justify-between gap-4 text-cocoa">
                  <span>{formatRupees(BUDGET_MIN)}</span>
                  <span>{formatRupees(BUDGET_MAX)}</span>
                </p>
              </div>
            )}

            {!name && (
              <>
                <dl className="summary">
                  {summary.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <a href={whatsappLink(number, plannerMessage(text.budget_message, answers))} className="btn btn-whatsapp btn-large w-full" rel="noopener">
                  {text.budget_button}
                </a>
              </>
            )}
          </div>

          <p role="alert" className="planner-error">
            {error}
          </p>
          <div className="planner-nav">
            {step > 0 && (
              <button type="button" className="btn btn-secondary" onClick={() => go(step - 1)}>
                Back
              </button>
            )}
            {name && (
              <button type="button" className="btn btn-primary ml-auto" onClick={next}>
                {step === STEPS.length - 1 ? "See summary" : "Next"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
