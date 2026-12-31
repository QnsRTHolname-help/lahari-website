import { CartView } from "../../../components/cart/cart-view";
import { Container } from "../../../components/container";
import { database } from "../../../lib/database";
import { readPageContent } from "../../../lib/page-content";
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
  const db = await database();
  const [words, furniture, whatsappNumber] = await Promise.all([
    readPageContent(db, "cart"),
    readPageContent(db, "furniture"),
    readSetting(db, "whatsapp_number"),
  ]);
  return (
    <Container className="py-8">
      <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-display text-4xl leading-tight">{words.cart_title}</h1>
      <CartView words={words} productsButton={furniture.furniture_products_button} whatsappNumber={whatsappNumber} />
    </div>
    </Container>
  );
}
