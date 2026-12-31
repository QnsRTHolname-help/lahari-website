import { CartView } from "../../../components/cart/cart-view";
import { Container } from "../../../components/container";
import { database } from "../../../lib/database";
import { pageMetadata } from "../../../lib/seo";
import { readSetting } from "../../../lib/settings";

export function generateMetadata() {
  return pageMetadata({
    title: "Your cart",
    description: "The furniture you have chosen, ready to send on WhatsApp.",
    path: "/cart",
    index: false,
  });
}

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
