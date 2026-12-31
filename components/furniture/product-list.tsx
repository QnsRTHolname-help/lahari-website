import Link from "next/link";
import type { PageContent } from "../../lib/page-content";
import type { Product } from "../../lib/products";
import { Container } from "../container";
import { ProductCard } from "./product-card";

type Props = { title: string; words: PageContent<"furniture">; products: Product[] };

export function ProductList({ title, words, products }: Props) {
  return (
    <Container className="py-8">
      <h1 className="mb-6 font-display text-4xl leading-tight">{title}</h1>
      {products.length === 0 ? (
        <p>
          {words.furniture_empty_text}{" "}
          <Link href="/furniture/products" className="inline-flex min-h-12 items-center underline underline-offset-4">{words.furniture_products_button}</Link>
        </p>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </ul>
      )}
    </Container>
  );
}
