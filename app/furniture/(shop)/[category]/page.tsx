import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductList } from "../../../../components/furniture/product-list";
import { listCategories } from "../../../../lib/content";
import { database } from "../../../../lib/database";
import { listProducts } from "../../../../lib/products";

export const dynamic = "force-dynamic";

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
  return <ProductList title={name} products={await listProducts(await database(), slug)} />;
}
