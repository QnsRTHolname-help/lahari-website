import type { Metadata } from "next";
import { ProductList } from "../../../../../components/furniture/product-list";
import { database } from "../../../../../lib/database";
import { readPageContent } from "../../../../../lib/page-content";
import { listProducts } from "../../../../../lib/products";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await readPageContent(await database(), "furniture")).furniture_all_title };
}

export default async function AllProductsPage() {
  const db = await database();
  const [words, products] = await Promise.all([readPageContent(db, "furniture"), listProducts(db)]);
  return <ProductList title={words.furniture_all_title} words={words} products={products} />;
}
