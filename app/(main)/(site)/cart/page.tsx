import { CartView } from "../../../../site/components/cart/cart-view";
import { Container } from "../../../../site/components/container";
import { database } from "../../../../site/lib/database";
import { readPageContent } from "../../../../site/lib/page-content";
import { pageMetadata } from "../../../../site/lib/seo";
import { readSetting } from "../../../../site/lib/settings";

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
      <h1 className="mb-8 text-display lg:text-display-wide">{words.cart_title}</h1>
      <CartView words={words} productsButton={furniture.furniture_products_button} whatsappNumber={whatsappNumber} />
    </Container>
  );
}
