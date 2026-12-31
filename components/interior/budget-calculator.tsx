"use client";

import { useEffect, useRef } from "react";
import {
  BUDGET_STOPS, LAST_STEP, MAX_ROOMS, MIN_ROOMS, PLACES, canContinue, enquiryMessage, type Area,
} from "../../lib/calculator";
import { formatRupees } from "../../lib/money";
import type { PageContent } from "../../lib/page-content";
import { whatsappLink } from "../../lib/whatsapp";
import { useAnswers } from "./use-answers";

const QUESTIONS = [
  "budget_place_question",
  "budget_areas_question",
  "budget_rooms_question",
  "budget_amount_question",
  "budget_ready_title",
] as const;

type Props = {
  text: PageContent<"interior">;
  areas: Area[];
  whatsappNumber: string | null;
};

const option = "flex min-h-12 cursor-pointer items-center gap-3 px-4";
const button = "min-h-12 min-w-12 px-4 disabled:opacity-50";

export function BudgetCalculator({ text, areas, whatsappNumber }: Props) {
  const [answers, save] = useAnswers(areas);
  const { step, place, rooms, budget } = answers;
  const question = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const message = enquiryMessage(answers, areas, text.budget_message);

  // After Next or Back, keyboard and screen reader users start at the new question.
  useEffect(() => {
    if (moved.current) question.current?.focus();
    moved.current = false;
  }, [step]);

  function go(to: number) {
    moved.current = true;
    save({ ...answers, step: to });
  }

  function toggleArea(slug: string) {
    const chosen = answers.areas.includes(slug)
      ? answers.areas.filter((area) => area !== slug)
      : [...answers.areas, slug];
    save({ ...answers, areas: chosen });
  }

  return (
    <section aria-labelledby="calculator-title" id="budget">
      <h2 id="calculator-title">{text.budget_title}</h2>
      <p>Question {step + 1} of {QUESTIONS.length}</p>
      <progress value={step + 1} max={QUESTIONS.length} aria-label="Progress" className="w-full" />

      <h3 ref={question} tabIndex={-1} id="calculator-question">{text[QUESTIONS[step]]}</h3>

      {step === 0 && (
        <div role="radiogroup" aria-labelledby="calculator-question">
          {PLACES.map((name) => (
            <label key={name} className={option}>
              <input type="radio" name="place" checked={place === name} onChange={() => save({ ...answers, place: name })} />
              {name}
            </label>
          ))}
        </div>
      )}

      {step === 1 && (
        <div role="group" aria-labelledby="calculator-question">
          <p>Choose one or more.</p>
          {areas.map(({ slug, name }) => (
            <label key={slug} className={option}>
              <input type="checkbox" checked={answers.areas.includes(slug)} onChange={() => toggleArea(slug)} />
              {name}
            </label>
          ))}
        </div>
      )}

      {step === 2 && (
        <div role="group" aria-labelledby="calculator-question" className="flex items-center gap-4">
          <button type="button" className={button} aria-label="One room fewer" disabled={rooms <= MIN_ROOMS}
            onClick={() => save({ ...answers, rooms: rooms - 1 })}>−</button>
          <output aria-live="polite">{rooms}</output>
          <button type="button" className={button} aria-label="One room more" disabled={rooms >= MAX_ROOMS}
            onClick={() => save({ ...answers, rooms: rooms + 1 })}>+</button>
        </div>
      )}

      {step === 3 && (
        <div>
          <output className="block">{formatRupees(budget)}</output>
          <input type="range" min={0} max={BUDGET_STOPS.length - 1} step={1} value={BUDGET_STOPS.indexOf(budget)}
            onChange={(event) => save({ ...answers, budget: BUDGET_STOPS[Number(event.target.value)] })}
            aria-labelledby="calculator-question" aria-valuetext={formatRupees(budget)} className="h-12 w-full" />
          <div className="flex justify-between" aria-hidden="true">
            <span>{formatRupees(BUDGET_STOPS[0])}</span>
            <span>{formatRupees(BUDGET_STOPS[BUDGET_STOPS.length - 1])}</span>
          </div>
        </div>
      )}

      {step === LAST_STEP && (
        <div>
          <p data-testid="enquiry">{message}</p>
          <a href={whatsappLink(whatsappNumber, message)} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center px-4">Send on WhatsApp</a>
        </div>
      )}

      <div className="flex gap-4">
        {step > 0 && <button type="button" className={button} onClick={() => go(step - 1)}>Back</button>}
        {step < LAST_STEP && (
          <button type="button" className={button} disabled={!canContinue(answers)} onClick={() => go(step + 1)}>Next</button>
        )}
      </div>
    </section>
  );
}
