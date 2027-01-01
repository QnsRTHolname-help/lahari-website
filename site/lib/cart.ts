import { formatRupees } from "./money";

// The browser keeps product ids and quantities only. Names and prices always come from the
// database, so a changed price shows correctly in a cart saved earlier.
export type CartLine = { id: number; quantity: number };

export type CartProduct = { id: number; name: string; tag: string; price: number };

export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

function wholeNumberFrom1(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 1;
}

// Reads what an earlier visit saved, dropping anything damaged.
export function parseCart(saved: string | null): CartLine[] {
  let data: unknown;
  try {
    data = JSON.parse(saved ?? "null");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const lines = new Map<number, CartLine>();
  for (const item of data as unknown[]) {
    if (typeof item !== "object" || item === null) continue;
    const { id, quantity } = item as Record<string, unknown>;
    if (!wholeNumberFrom1(id) || !wholeNumberFrom1(quantity) || lines.has(id)) continue;
    lines.set(id, { id, quantity: Math.min(quantity, MAX_QUANTITY) });
    if (lines.size === MAX_LINES) break;
  }
  return [...lines.values()];
}

// A full cart is returned unchanged, so callers can tell that nothing was added.
export function addToCart(lines: CartLine[], id: number): CartLine[] {
  const line = lines.find((item) => item.id === id);
  if (line) return setQuantity(lines, id, line.quantity + 1);
  return lines.length >= MAX_LINES ? lines : [...lines, { id, quantity: 1 }];
}

// A quantity below 1 removes the line.
export function setQuantity(lines: CartLine[], id: number, quantity: number): CartLine[] {
  if (quantity < 1) return lines.filter((line) => line.id !== id);
  const line = lines.find((item) => item.id === id);
  const next = Math.min(Math.floor(quantity), MAX_QUANTITY);
  if (!line || line.quantity === next) return lines;
  return lines.map((item) => (item.id === id ? { id, quantity: next } : item));
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

// Joins the cart to current products. Ids no longer on sale (hidden or deleted) are listed apart.
export function matchCart<P extends CartProduct>(lines: CartLine[], products: P[]) {
  const byId = new Map(products.map((product) => [product.id, product]));
  const items: { product: P; quantity: number }[] = [];
  const unavailable: number[] = [];
  for (const { id, quantity } of lines) {
    const product = byId.get(id);
    if (product) items.push({ product, quantity });
    else unavailable.push(id);
  }
  return { items, unavailable };
}

type Item = { product: CartProduct; quantity: number };

export function cartTotal(items: Item[]): number {
  return items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
}

// "opening" is the cart_message wording, which the admin can change.
export function orderMessage(opening: string, items: Item[]): string {
  const lines = items.map(
    ({ product, quantity }, index) =>
      `${index + 1}. ${product.name} (${product.tag}), quantity: ${quantity}, price: ${formatRupees(product.price)}` +
      (quantity > 1 ? ` each, ${formatRupees(product.price * quantity)}` : ""),
  );
  return [opening, ...lines, `Total: ${formatRupees(cartTotal(items))}`].join("\n");
}
