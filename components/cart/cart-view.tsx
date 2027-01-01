"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cartTotal, matchCart, MAX_QUANTITY, orderMessage } from "../../lib/cart";
import { productPath } from "../../lib/links";
import { formatRupees } from "../../lib/money";
import type { PageContent } from "../../lib/page-content";
import type { Product } from "../../lib/products";
import { whatsappLink } from "../../lib/whatsapp";
import { ButtonLink, buttonClass } from "../button";
import { SampleMark } from "../furniture/sample-mark";
import { PhotoFrame } from "../photo-frame";
import { changeQuantity, removeProducts, useCart } from "./use-cart";

type Loaded = { ids: string; products: Product[] };

type Props = { words: PageContent<"cart">; productsButton: string; whatsappNumber: string | null };

export function CartView({ words, productsButton, whatsappNumber }: Props) {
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
    <p role="status" className="glass cut mb-4 p-4">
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
        <p className="mb-8 text-lead text-cocoa">{words.cart_empty_text}</p>
        <ButtonLink href="/furniture/products">{productsButton}</ButtonLink>
      </>
    );
  }
  if (!known) {
    if (!failed) return <p>Loading your cart…</p>;
    return (
      <div role="alert">
        <p className="mb-6">Your cart could not be loaded. Your products are still saved.</p>
        <button type="button" className={buttonClass()}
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
      <div className="grid-12 gap-y-4">
        <ul className="col-span-full grid gap-4 self-start lg:col-span-7">
          {items.map(({ product, quantity }) => (
            <li key={product.id} data-testid="cart-line" className="glass cut grid grid-cols-[6rem_1fr] gap-x-4 gap-y-3 p-4 [--cut:2rem]">
              <div className="relative self-start">
                <PhotoFrame photo={product.photo} alt="" sizes="6rem" className="aspect-square" />
                {product.isPlaceholder && <SampleMark className="absolute inset-x-1.5 bottom-1.5 text-center" />}
              </div>
              <div>
                <Link href={productPath(product)} className="flex min-h-12 items-center font-semibold underline-offset-4 hover:underline">
                  {product.name}
                </Link>
                <p className="text-cocoa">{product.tag}</p>
                <p className="font-display text-title font-semibold lining-nums">{formatRupees(product.price * quantity)}</p>
                <p className="font-display text-[1.25rem] font-semibold text-cocoa lining-nums">{formatRupees(product.price)} each</p>
              </div>
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label={`Quantity of ${product.name}`} className="flex items-center rounded-full border-2 border-cocoa">
                  <button type="button" aria-label={`One less ${product.name}`} disabled={quantity === 1}
                    onClick={() => changeQuantity(product.id, quantity - 1)}
                    className="size-12 rounded-full text-2xl disabled:opacity-40">−</button>
                  <span aria-live="polite" className="min-w-10 text-center font-display text-title font-semibold lining-nums">{quantity}</span>
                  <button type="button" aria-label={`One more ${product.name}`} disabled={quantity === MAX_QUANTITY}
                    onClick={() => changeQuantity(product.id, quantity + 1)}
                    className="size-12 rounded-full text-2xl disabled:opacity-40">+</button>
                </div>
                <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeProducts([product.id])}
                  className="min-h-12 px-3 underline underline-offset-4">Remove</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="glass cut col-span-full self-start p-5 [--cut:2rem] lg:sticky lg:top-26 lg:col-span-5 lg:p-8">
          <p className="flex items-baseline justify-between pb-4 font-display text-heading font-semibold">
            <span>Total</span>
            <span data-testid="cart-total" className="lining-nums">{formatRupees(cartTotal(items))}</span>
          </p>
          <ButtonLink href={whatsappLink(whatsappNumber, orderMessage(words.cart_message, items))} variant="whatsapp" className="btn-large w-full">
            {words.cart_button}
          </ButtonLink>
          <p className="mt-3 text-center text-cocoa">{words.cart_note}</p>
        </div>
      </div>
    </>
  );
}
