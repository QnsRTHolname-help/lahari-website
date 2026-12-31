import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductList } from "../../../../../components/furniture/product-list";
import { listCategories } from "../../../../../lib/content";
import { database } from "../../../../../lib/database";
import { readPageContent } from "../../../../../lib/page-content";
import { listProducts } from "../../../../../lib/products";

type Props = { params: Promise<{ category: string }> };

async function findCategory({ params }: Props) {
  const { category: slug } = await params;
  const categories = await listCategories(await database(), "furniture");
  return categories.find((category) => category.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await findCategory(props)).name };
}

export default async function CategoryPage(props: Props) {
  const { slug, name } = await findCategory(props);
  const db = await database();
  const [words, products] = await Promise.all([readPageContent(db, "furniture"), listProducts(db, slug)]);
  return <ProductList title={name} words={words} products={products} />;
}
