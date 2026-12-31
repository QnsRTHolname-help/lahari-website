export const STEPS = ["name", "phone", "interest", "message"] as const;
export type Field = (typeof STEPS)[number];
export type ContactAnswers = Record<Field, string>;

export const EMPTY_CONTACT: ContactAnswers = { name: "", phone: "", interest: "", message: "" };
export const MAX_NAME = 60;
export const MAX_MESSAGE = 500;

// An Indian mobile number typed any common way becomes +91XXXXXXXXXX. A number from
// another country needs its + and country code. Anything else is null.
export function normalisePhone(typed: string): string | null {
  const compact = typed.replace(/[\s().-]/g, "");
  const indian = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  if (indian) return `+91${indian[1]}`;
  return /^\+(?!91)[1-9]\d{7,14}$/.test(compact) ? compact : null;
}

// What to tell the visitor, or null when the answer is good.
export function fieldError(field: Field, value: string, interests: readonly string[]): string | null {
  const text = value.trim();
  switch (field) {
    case "name":
      if (!/\p{L}/u.test(text)) return "Please enter your name.";
      return text.length > MAX_NAME ? `Please use ${MAX_NAME} letters or fewer.` : null;
    case "phone":
      if (text === "") return "Please enter your phone number.";
      return normalisePhone(text) === null
        ? "Please check the number. It should have 10 digits, or start with + and a country code."
        : null;
    case "interest":
      return interests.includes(value) ? null : "Please choose one.";
    case "message":
      if (text === "") return "Please write a short message.";
      return text.length > MAX_MESSAGE ? `Please use ${MAX_MESSAGE} letters or fewer.` : null;
  }
}

export function contactMessage(answers: ContactAnswers): string {
  return [
    "Hi, I would like to get in touch.",
    `Name: ${answers.name.trim()}`,
    `Phone: ${normalisePhone(answers.phone) ?? answers.phone.trim()}`,
    `Interested in: ${answers.interest}`,
    `Message: ${answers.message.trim()}`,
  ].join("\n");
}
