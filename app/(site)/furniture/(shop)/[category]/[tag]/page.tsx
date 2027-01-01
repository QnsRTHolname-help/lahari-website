import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AddButton } from "../../../../../../components/cart/add-button";
import { Container } from "../../../../../../components/container";
import { Gallery } from "../../../../../../components/furniture/gallery";
import { ProductView } from "../../../../../../components/furniture/product-view";
import { SampleMark } from "../../../../../../components/furniture/sample-mark";
import { PageTransition } from "../../../../../../components/page-transition";
import { database } from "../../../../../../lib/database";
import { productPath } from "../../../../../../lib/links";
import { formatRupees } from "../../../../../../lib/money";
import { findProduct } from "../../../../../../lib/products";
import { pageMetadata } from "../../../../../../lib/seo";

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
  const product = await readProduct(props);
  return pageMetadata({
    title: `${product.name} (${product.tag})`,
    description: product.description,
    path: productPath(product),
    photo: product.photo,
  });
}

export default async function ProductPage(props: Props) {
  const product = await readProduct(props);
  return (
    <PageTransition>
    <Container className="py-6 lg:py-12">
      <ProductView tag={product.tag} />
      <div data-product className="grid-12 gap-y-8">
      <div className="col-span-full lg:col-span-7"><Gallery photos={product.photos} name={product.name} /></div>
      <div className="glass cut col-span-full self-start p-6 lg:col-span-5 [--cut:2rem] lg:p-8">
        <h1 className="text-heading lg:text-display">{product.name}</h1>
        <p className="mt-1">{product.tag} {product.isPlaceholder && <SampleMark />}</p>
        <p className="mt-4 font-display text-heading font-semibold lining-nums">{formatRupees(product.price)}</p>
        <p className="mt-4 max-w-prose whitespace-pre-line">{product.description}</p>
        <AddButton id={product.id} name={product.name} tag={product.tag} className="mt-6 w-full sm:w-auto sm:min-w-60" />
      </div>
    </div>
    </Container>
    </PageTransition>
  );
}
