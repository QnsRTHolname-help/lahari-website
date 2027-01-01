import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductList } from "../../../../../../site/components/furniture/product-list";
import { listCategories } from "../../../../../../site/lib/content";
import { database } from "../../../../../../site/lib/database";
import { readPageContent } from "../../../../../../site/lib/page-content";
import { listProducts } from "../../../../../../site/lib/products";
import { pageMetadata } from "../../../../../../site/lib/seo";

type Props = { params: Promise<{ category: string }> };

async function findCategory({ params }: Props) {
  const { category: slug } = await params;
  const categories = await listCategories(await database(), "furniture");
  return categories.find((category) => category.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, name, photo } = await findCategory(props);
  return pageMetadata({
    title: name,
    description: `${name} with photos, codes and prices. Choose what you like and enquire on WhatsApp.`,
    path: `/furniture/${slug}`,
    photo,
  });
}

export default async function CategoryPage(props: Props) {
  const { slug, name } = await findCategory(props);
  const db = await database();
  const [words, products] = await Promise.all([readPageContent(db, "furniture"), listProducts(db, slug)]);
  return <ProductList title={name} words={words} products={products} />;
}
