import type { Metadata } from "next";
import { CartView } from "../../../components/cart/cart-view";
import { Container } from "../../../components/container";
import { database } from "../../../lib/database";
import { readSetting } from "../../../lib/settings";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  return (
    <Container className="py-8">
      <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-display text-4xl leading-tight">Your cart</h1>
      <CartView whatsappNumber={await readSetting(await database(), "whatsapp_number")} />
    </div>
    </Container>
  );
}
