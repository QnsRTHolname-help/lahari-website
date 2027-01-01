export function slugFrom(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");
}

// "₹ 42,000" and "42000" both mean 42000. Anything else is NaN, which the checks refuse.
export function parsePrice(text: string): number {
  const digits = text.replace(/[₹,\s]/g, "");
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

// "98765 43210", "+91 98765-43210" and "098765 43210" all become 919876543210. Empty means not set.
export function parsePhone(text: string): string | null {
  const digits = text.replace(/[+\s()-]/g, "");
  if (digits === "") return null;
  const local = digits.replace(/^0/, "");
  return /^[6-9]\d{9}$/.test(local) ? `91${local}` : digits;
}
