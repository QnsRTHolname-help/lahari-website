"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  EMPTY_CONTACT, MAX_MESSAGE, MAX_NAME, STEPS, contactMessage, fieldError, type Field,
} from "../../../lib/contact-form";
import { whatsappLink } from "../../../lib/whatsapp";

const QUESTIONS: Record<Field, string> = {
  name: "What is your name?",
  phone: "What is your phone number?",
  interest: "What are you interested in?",
  message: "What would you like to tell us?",
};

const inputClass = "mt-4 w-full rounded-lg border border-ink/60 bg-white px-4 py-3";
const buttonClass = "flex min-h-12 flex-1 items-center justify-center rounded-lg px-4";

// Answers stay in this component. Nothing typed is sent to our server or saved in the browser.
export function ContactForm({ number, interests }: { number: string | null; interests: string[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(EMPTY_CONTACT);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const card = useRef<HTMLFieldSetElement>(null);
  const moved = useRef(false);

  const field = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const value = answers[field];

  function focusAnswer() {
    const inputs = card.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    const chosen = [...(inputs ?? [])].find((input) => input instanceof HTMLInputElement && input.checked);
    (chosen ?? inputs?.[0])?.focus();
  }

  // Not on first load, which would scroll the page down to the form.
  useEffect(() => {
    if (moved.current) focusAnswer();
  }, [step]);

  function change(next: string) {
    setAnswers({ ...answers, [field]: next });
    setError(null);
    setOpened(false);
  }

  function go(to: number) {
    moved.current = true;
    setError(null);
    setStep(to);
  }

  function check(): boolean {
    const found = fieldError(field, value, interests);
    setError(found);
    if (found !== null) focusAnswer();
    return found === null;
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isLast && check()) go(step + 1);
  }

  // A real link, so phones hand it to the WhatsApp app and no pop-up blocker stops it.
  function onOpen(event: MouseEvent) {
    if (check()) setOpened(true);
    else event.preventDefault();
  }

  const described = { "aria-invalid": error !== null, "aria-describedby": error === null ? undefined : "contact-error" };

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-lg border border-ink/20 p-5">
      <p>Question {step + 1} of {STEPS.length}</p>
      <progress className="sr-only" value={step + 1} max={STEPS.length} aria-hidden />

      <fieldset key={field} ref={card} className="contact-card mt-2 min-w-0">
        <legend className="text-2xl font-semibold" id="contact-question">{QUESTIONS[field]}</legend>

        {field === "name" && (
          <input
            className={inputClass} aria-labelledby="contact-question" {...described} type="text" autoComplete="name"
            enterKeyHint="next" maxLength={MAX_NAME} value={value} onChange={(e) => change(e.target.value)}
          />
        )}
        {field === "phone" && (
          <input
            className={inputClass} aria-labelledby="contact-question" {...described} type="tel" autoComplete="tel"
            enterKeyHint="next" maxLength={24} value={value} onChange={(e) => change(e.target.value)}
          />
        )}
        {field === "interest" && (
          <div className="mt-4 flex flex-col gap-3">
            {interests.map((interest) => (
              <label
                key={interest}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-ink/60 px-4 py-2 has-checked:bg-ink has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
              >
                <input
                  {...described} type="radio" name="interest" value={interest} checked={value === interest}
                  onChange={() => change(interest)} className="size-5"
                />
                {interest}
              </label>
            ))}
          </div>
        )}
        {field === "message" && (
          <textarea
            className={inputClass} aria-labelledby="contact-question" {...described} rows={4}
            maxLength={MAX_MESSAGE} value={value} onChange={(e) => change(e.target.value)}
          />
        )}
      </fieldset>

      <p id="contact-error" role="alert" className="mt-3 min-h-7 font-semibold text-red-800">{error}</p>

      <div className="mt-3 flex gap-3">
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} className={`${buttonClass} border border-ink`}>Back</button>
        )}
        {isLast ? (
          <a
            href={whatsappLink(number, contactMessage(answers))} onClick={onOpen}
            target="_blank" rel="noopener noreferrer" className={`${buttonClass} bg-ink text-cream`}
          >
            Send on WhatsApp
          </a>
        ) : (
          <button type="submit" className={`${buttonClass} bg-ink text-cream`}>Next</button>
        )}
      </div>
      <p role="status" className="mt-3">
        {opened && "Your message is ready in WhatsApp. Press send there. If it did not open, tap the button again."}
      </p>
    </form>
  );
}
