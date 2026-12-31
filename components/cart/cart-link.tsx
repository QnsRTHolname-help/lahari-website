"use client";

import Link from "next/link";
import { countItems } from "../../lib/cart";
import { useCart } from "./use-cart";

export function CartLink() {
  const count = countItems(useCart() ?? []);
  const label = count === 0 ? "Cart, empty" : `Cart, ${count} ${count === 1 ? "item" : "items"}`;
  return (
    <Link href="/cart" aria-label={label} data-cart-target
      className="relative inline-flex size-12 shrink-0 items-center justify-center">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7" fill="none" stroke="currentColor"
        strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 4h2.6l2.3 11h10.4l2.2-8H6" />
        <circle cx="9" cy="19" r="1.4" />
        <circle cx="16.5" cy="19" r="1.4" />
      </svg>
      {count > 0 && (
        <span aria-hidden="true" data-testid="cart-count"
          className="absolute right-0 top-0 min-w-6 rounded-full bg-ink px-1.5 text-center text-sm leading-6 text-cream">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
