/** A link that opens a chat with the message typed in. The number is digits only, with country code. */
export function whatsappUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) throw new Error("The whatsapp_number setting is not a phone number");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
