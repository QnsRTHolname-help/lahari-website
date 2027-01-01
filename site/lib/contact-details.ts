import { readSetting } from "./settings";
import { PHONE } from "./whatsapp";

export type Phone = { href: string; label: string };
// "phone" has the same format as whatsapp_number. Each detail is null until the client's own is saved.
export type ContactDetails = { phone: Phone | null; address: string | null; mapUrl: string | null };

export function parsePhone(value: string | null): Phone | null {
  if (value === null || !PHONE.test(value)) return null;
  const indian = /^91(\d{5})(\d{5})$/.exec(value);
  return { href: `tel:+${value}`, label: indian ? `+91 ${indian[1]} ${indian[2]}` : `+${value}` };
}

export function parseAddress(value: string | null): string | null {
  const address = value?.trim() ?? "";
  return address === "" || address === "PLACEHOLDER" ? null : address;
}

export function parseMapUrl(value: string | null): string | null {
  return value !== null && URL.canParse(value) && new URL(value).protocol === "https:" ? value : null;
}

export async function readContactDetails(db: D1Database): Promise<ContactDetails> {
  const [phone, address, mapUrl] = await Promise.all(
    ["phone", "address", "map_url"].map((key) => readSetting(db, key)),
  );
  return { phone: parsePhone(phone), address: parseAddress(address), mapUrl: parseMapUrl(mapUrl) };
}
