import type { Metadata } from "next";
import { ProductList } from "../../../../components/furniture/product-list";
import { database } from "../../../../lib/database";
import { listProducts } from "../../../../lib/products";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "All Products" };

export default async function AllProductsPage() {
  return <ProductList title="All Products" products={await listProducts(await database())} />;
}
