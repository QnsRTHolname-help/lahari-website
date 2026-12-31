import { ProductList } from "../../../../../components/furniture/product-list";
import { database } from "../../../../../lib/database";
import { listProducts } from "../../../../../lib/products";
import { pageMetadata } from "../../../../../lib/seo";

export function generateMetadata() {
  return pageMetadata({
    title: "All Furniture",
    description: "Every piece of furniture with its photo, code and price. Choose what you like and enquire on WhatsApp.",
    path: "/furniture/products",
  });
}

export default async function AllProductsPage() {
  return <ProductList title="All Products" products={await listProducts(await database())} />;
}
