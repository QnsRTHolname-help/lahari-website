"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cartTotal, matchCart, MAX_QUANTITY, orderMessage } from "../../lib/cart";
import { productPath } from "../../lib/links";
import { formatRupees } from "../../lib/money";
import type { Product } from "../../lib/products";
import { whatsappLink } from "../../lib/whatsapp";
import { Photo } from "../furniture/photo";
import { SampleMark } from "../furniture/sample-mark";
import { changeQuantity, removeProducts, useCart } from "./use-cart";

type Loaded = { ids: string; products: Product[] };

export function CartView({ whatsappNumber }: { whatsappNumber: string | null }) {
  const lines = useCart();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [removedCount, setRemovedCount] = useState(0);

  const ids = lines?.map((line) => line.id).join(",") ?? "";
  // Removing a line needs no new request, because its details are already here.
  const known = loaded !== null && ids.split(",").every((id) => loaded.ids.split(",").includes(id));

  useEffect(() => {
    if (ids === "" || known) return;
    const request = new AbortController();
    fetch(`/api/products?ids=${ids}`, { signal: request.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const products = (await response.json()) as Product[];
        const gone = ids.split(",").map(Number).filter((id) => !products.some((product) => product.id === id));
        setLoaded({ ids, products });
        setFailed(false);
        if (gone.length > 0) {
          setRemovedCount((count) => count + gone.length);
          removeProducts(gone);
        }
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true);
      });
    return () => request.abort();
  }, [ids, known, attempt]);

  const notice = removedCount > 0 && (
    <p role="status" className="mb-6 border-l-4 border-ink pl-4">
      {removedCount === 1
        ? "One product is no longer available, so it was removed from your cart."
        : `${removedCount} products are no longer available, so they were removed from your cart.`}
    </p>
  );

  if (lines === null) return <p>Loading your cart…</p>;
  if (lines.length === 0) {
    return (
      <>
        {notice}
        <p className="mb-6">Your cart is empty.</p>
        <Link href="/furniture/products"
          className="inline-flex min-h-12 items-center bg-ink px-6 font-semibold text-cream">
          See all products
        </Link>
      </>
    );
  }
  if (!known) {
    if (!failed) return <p>Loading your cart…</p>;
    return (
      <div role="alert">
        <p className="mb-6">Your cart could not be loaded. Your products are still saved.</p>
        <button type="button" className="min-h-12 bg-ink px-6 font-semibold text-cream"
          onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>
          Try again
        </button>
      </div>
    );
  }

  const { items } = matchCart(lines, loaded.products);
  return (
    <>
      {notice}
      <ul className="divide-y divide-ink/15 border-y border-ink/15">
        {items.map(({ product, quantity }) => (
          <li key={product.id} data-testid="cart-line" className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-3 py-5">
            <Photo photo={product.photo} sizes="6rem" className="aspect-square w-full object-cover" />
            <div>
              <Link href={productPath(product)} className="font-semibold underline-offset-4 hover:underline">
                {product.name}
              </Link>
              <p>{product.tag} {product.isPlaceholder && <SampleMark />}</p>
              <p>{formatRupees(product.price)}</p>
            </div>
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label={`Quantity of ${product.name}`} className="flex items-center border border-ink/40">
                <button type="button" aria-label={`One less ${product.name}`} disabled={quantity === 1}
                  onClick={() => changeQuantity(product.id, quantity - 1)}
                  className="size-12 text-2xl disabled:opacity-40">−</button>
                <span aria-live="polite" className="min-w-10 text-center tabular-nums">{quantity}</span>
                <button type="button" aria-label={`One more ${product.name}`} disabled={quantity === MAX_QUANTITY}
                  onClick={() => changeQuantity(product.id, quantity + 1)}
                  className="size-12 text-2xl disabled:opacity-40">+</button>
              </div>
              <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeProducts([product.id])}
                className="min-h-12 px-3 underline underline-offset-4">Remove</button>
              <p className="font-semibold tabular-nums">{formatRupees(product.price * quantity)}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="flex justify-between py-6 text-2xl font-semibold">
        <span>Total</span>
        <span data-testid="cart-total" className="tabular-nums">{formatRupees(cartTotal(items))}</span>
      </p>
      <a href={whatsappLink(whatsappNumber, orderMessage(items))} target="_blank" rel="noopener noreferrer"
        className="flex min-h-14 items-center justify-center bg-ink px-6 text-xl font-semibold text-cream">
        Order / Enquiry
      </a>
      <p className="mt-3 text-center">Opens WhatsApp with your list ready to send.</p>
    </>
  );
}
