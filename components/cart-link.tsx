"use client";

import Link from "next/link";
import { countItems } from "../lib/cart";
import { useCart } from "./cart/use-cart";

/** The header's cart, with the number of items in it. Added products fly to data-cart-target. */
export function CartLink() {
  const count = countItems(useCart() ?? []);
  const label = count === 0 ? "Cart" : `Cart, ${count} ${count === 1 ? "item" : "items"}`;
  return (
    <Link href="/cart" aria-label={label} data-cart-target className="relative flex size-13 items-center justify-center">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M2 4h3l2.6 11h10.6L21 7.5H6" />
        <circle cx="9" cy="19.5" r="1.25" />
        <circle cx="17" cy="19.5" r="1.25" />
      </svg>
      {count > 0 && (
        <span aria-hidden="true" data-testid="cart-count"
          className="absolute -right-0.5 -top-0.5 min-w-7 rounded-full bg-clay text-cream px-1.5 text-center font-display text-[1.25rem] font-semibold leading-7 lining-nums">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
