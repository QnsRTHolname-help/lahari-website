"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { buttonClass } from "../../../../site/components/button";
import { Stagger } from "../../../../site/components/stagger";
import {
  EMPTY_CONTACT, MAX_MESSAGE, MAX_NAME, STEPS, contactMessage, fieldError, type Field,
} from "../../../../site/lib/contact-form";
import { whatsappLink } from "../../../../site/lib/whatsapp";

type Props = {
  number: string | null;
  interests: string[];
  /** First line of the WhatsApp message. */
  opening: string;
  questions: Record<Field, string>;
};

const inputClass = "field mt-4";

// Answers stay in this component. Nothing typed is sent to our server or saved in the browser.
export function ContactForm({ number, interests, opening, questions }: Props) {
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
    <form onSubmit={onSubmit} noValidate className="glass p-6 cut [--cut:2rem] sm:p-10">
      <p className="text-cocoa">Question {step + 1} of {STEPS.length}</p>
      <div aria-hidden className="mt-3 flex gap-2">
        {STEPS.map((name, index) => (
          <span key={name} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${index <= step ? "bg-clay" : "bg-sand"}`} />
        ))}
      </div>

      <fieldset key={field} ref={card} className="contact-card mt-6 min-w-0">
        <legend className="font-display text-heading font-semibold" id="contact-question">{questions[field]}</legend>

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
          <Stagger onLoad className="mt-4 flex flex-col gap-3">
            {interests.map((interest) => (
              <label
                key={interest}
                className="flex min-h-13 cursor-pointer items-center gap-3 rounded-2xl bg-white/60 px-5 py-2 font-semibold transition-[background-color,color,scale] duration-200 active:scale-[0.98] motion-reduce:scale-none has-checked:bg-clay has-checked:text-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-clay"
              >
                <input
                  {...described} type="radio" name="interest" value={interest} checked={value === interest}
                  onChange={() => change(interest)} className="size-5 shrink-0 accent-clay focus-visible:outline-none"
                />
                {interest}
              </label>
            ))}
          </Stagger>
        )}
        {field === "message" && (
          <textarea
            className={inputClass} aria-labelledby="contact-question" {...described} rows={4}
            maxLength={MAX_MESSAGE} value={value} onChange={(e) => change(e.target.value)}
          />
        )}
      </fieldset>

      <p id="contact-error" role="alert" className="mt-3 min-h-7 font-semibold text-error">{error}</p>

      {/* The one filled button in the form is the last one, which opens WhatsApp. */}
      <div className="mt-3 flex gap-3">
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} className={buttonClass("light", "flex-1 [--edge:none] [--fill:transparent]")}>Back</button>
        )}
        {isLast ? (
          <a
            href={whatsappLink(number, contactMessage(opening, answers))} onClick={onOpen}
            target="_blank" rel="noopener noreferrer" className={buttonClass("whatsapp", "flex-1")}
          >
            Send on WhatsApp
          </a>
        ) : (
          <button type="submit" className={buttonClass("secondary", "flex-1")}>Next</button>
        )}
      </div>
      <p role="status" className={opened ? "mt-4" : ""}>
        {opened && "Your message is ready in WhatsApp. Press send there. If it did not open, tap the button again."}
      </p>
    </form>
  );
}
