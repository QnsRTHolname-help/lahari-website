"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";
import { flyToCart } from "./fly-to-cart";
import { addProduct } from "./use-cart";

type Props = { id: number; name: string; className?: string };

// Must sit inside an element marked data-product, whose first image flies to the cart.
export function AddButton({ id, name, className = "" }: Props) {
  const [message, setMessage] = useState<"Added" | "Limit reached" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function add(event: MouseEvent<HTMLButtonElement>) {
    const added = addProduct(id);
    if (added) flyToCart(event.currentTarget.closest("[data-product]")?.querySelector("img") ?? null);
    setMessage(added ? "Added" : "Limit reached");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 1600);
  }

  return (
    <>
      <button type="button" onClick={add} aria-label={`Add ${name} to cart`}
        className={`min-h-12 bg-ink px-5 font-semibold text-cream active:scale-[0.97] ${className}`}>
        {message ?? "Add"}
      </button>
      <span role="status" className="sr-only">{message && `${name}: ${message}`}</span>
    </>
  );
}
