export const PHONE = /^[1-9]\d{9,14}$/; // country code then number, digits only

// "number" is the whatsapp_number setting: country code then number, digits only.
// Anything else (such as the PLACEHOLDER value) gives a link where the visitor picks
// the chat, so a message can never reach a wrong number.
export function whatsappLink(number: string | null, message: string): string {
  const recipient = number !== null && PHONE.test(number) ? number : "";
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}
