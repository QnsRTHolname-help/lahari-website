"use client";

import { useMemo, useSyncExternalStore } from "react";
import { addToCart, type CartLine, parseCart, setQuantity } from "../../lib/cart";

const KEY = "lahari-cart";
const CHANGED = "lahari-cart-changed";

// Used when the browser refuses storage, so the cart still works until the page closes.
let fallback: string | null = null;

function read(): string | null {
  try {
    return fallback ?? localStorage.getItem(KEY);
  } catch {
    return fallback;
  }
}

function write(lines: CartLine[]) {
  const text = JSON.stringify(lines);
  try {
    localStorage.setItem(KEY, text);
    fallback = null;
  } catch {
    fallback = text;
  }
  window.dispatchEvent(new Event(CHANGED));
}

// "storage" fires when another tab changes the cart.
function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Null while the page is still loading, before the saved cart can be read.
export function useCart(): CartLine[] | null {
  const saved = useSyncExternalStore<string | null | undefined>(subscribe, read, () => undefined);
  return useMemo(() => (saved === undefined ? null : parseCart(saved)), [saved]);
}

// False when the cart is full and nothing was added.
export function addProduct(id: number): boolean {
  const before = parseCart(read());
  const after = addToCart(before, id);
  if (after === before) return false;
  write(after);
  return true;
}

export function changeQuantity(id: number, quantity: number) {
  write(setQuantity(parseCart(read()), id, quantity));
}

export function removeProducts(ids: number[]) {
  write(parseCart(read()).filter((line) => !ids.includes(line.id)));
}
