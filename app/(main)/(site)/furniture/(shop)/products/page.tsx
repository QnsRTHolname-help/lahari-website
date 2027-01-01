import { ProductList } from "../../../../../../site/components/furniture/product-list";
import { database } from "../../../../../../site/lib/database";
import { readPageContent } from "../../../../../../site/lib/page-content";
import { listProducts } from "../../../../../../site/lib/products";
import { pageMetadata } from "../../../../../../site/lib/seo";

export async function generateMetadata() {
  const { furniture_all_title } = await readPageContent(await database(), "furniture");
  return pageMetadata({
    title: furniture_all_title,
    description: "Every piece of furniture with its photo, code and price. Choose what you like and enquire on WhatsApp.",
    path: "/furniture/products",
  });
}

export default async function AllProductsPage() {
  const db = await database();
  const [words, products] = await Promise.all([readPageContent(db, "furniture"), listProducts(db)]);
  return <ProductList title={words.furniture_all_title} words={words} products={products} />;
}
