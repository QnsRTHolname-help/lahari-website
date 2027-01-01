"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { buttonClass, type ButtonVariant } from "../button";
import { track } from "../../lib/track";
import { flyToCart } from "./fly-to-cart";
import { addProduct } from "./use-cart";

type Props = { id: number; name: string; tag: string; className?: string; variant?: ButtonVariant };

// Must sit inside an element marked data-product, whose first image flies to the cart.
export function AddButton({ id, name, tag, className = "", variant }: Props) {
  const [message, setMessage] = useState<"Added" | "Limit reached" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function add(event: MouseEvent<HTMLButtonElement>) {
    const added = addProduct(id);
    if (added) {
      flyToCart(event.currentTarget.closest("[data-product]")?.querySelector("img") ?? null);
      track("add_to_cart", tag);
    }
    setMessage(added ? "Added" : "Limit reached");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 1600);
  }

  return (
    <>
      <button type="button" onClick={add} aria-label={`Add ${name} to cart`}
        className={buttonClass(variant, className)}>
        {/* "Added" always takes up its width, so the button never changes size. */}
        <span className="grid justify-items-center *:[grid-area:1/1]">
          <span>{message === "Limit reached" ? "Full" : (message ?? "Add")}</span>
          <span aria-hidden="true" className="invisible">Added</span>
        </span>
      </button>
      <span role="status" className="sr-only">{message && `${name}: ${message}`}</span>
    </>
  );
}
