import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AddButton } from "../../../../../components/cart/add-button";
import { Gallery } from "../../../../../components/furniture/gallery";
import { SampleMark } from "../../../../../components/furniture/sample-mark";
import { database } from "../../../../../lib/database";
import { productPath } from "../../../../../lib/links";
import { formatRupees } from "../../../../../lib/money";
import { findProduct } from "../../../../../lib/products";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string; tag: string }> };

async function readProduct({ params }: Props) {
  const { category, tag } = await params;
  const product = (await findProduct(await database(), tag.toUpperCase())) ?? notFound();
  // A product moved to another category keeps working at its old address.
  const path = productPath(product);
  if (path !== `/furniture/${category}/${tag}`) permanentRedirect(path);
  return product;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { name, description } = await readProduct(props);
  return { title: name, description };
}

export default async function ProductPage(props: Props) {
  const product = await readProduct(props);
  return (
    <main data-product className="mx-auto grid max-w-6xl gap-8 px-5 py-6 lg:grid-cols-2 lg:py-12">
      <Gallery photos={product.photos} name={product.name} />
      <div>
        <h1 className="text-3xl font-semibold">{product.name}</h1>
        <p className="mt-1">{product.tag} {product.isPlaceholder && <SampleMark />}</p>
        <p className="mt-4 text-3xl font-semibold tabular-nums">{formatRupees(product.price)}</p>
        <p className="mt-4 max-w-prose whitespace-pre-line">{product.description}</p>
        <AddButton id={product.id} name={product.name} className="mt-6 w-full sm:w-auto sm:min-w-60" />
      </div>
    </main>
  );
}
