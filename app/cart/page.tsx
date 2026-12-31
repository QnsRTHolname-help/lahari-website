import type { Metadata } from "next";
import { CartView } from "../../components/cart/cart-view";
import { database } from "../../lib/database";
import { readSetting } from "../../lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="mb-6 text-3xl font-semibold">Your cart</h1>
      <CartView whatsappNumber={await readSetting(await database(), "whatsapp_number")} />
    </main>
  );
}
