import Link from "next/link";
import type { PageContent } from "../../lib/page-content";
import type { Product } from "../../lib/products";
import { Container } from "../container";
import { Stagger } from "../stagger";
import { ProductCard } from "./product-card";

type Props = { title: string; words: PageContent<"furniture">; products: Product[] };

export function ProductList({ title, words, products }: Props) {
  return (
    <Container className="py-8">
      <h1 className="mb-8 text-display lg:mb-12 lg:text-display-wide">{title}</h1>
      {products.length === 0 ? (
        <p className="text-lead text-cocoa">
          {words.furniture_empty_text}{" "}
          <Link href="/furniture/products" className="inline-flex min-h-12 items-center underline underline-offset-4">{words.furniture_products_button}</Link>
        </p>
      ) : (
        <Stagger as="ul" onLoad className="grid-12 gap-y-6">
          {products.map((product, i) => <ProductCard key={product.id} product={product} priority={i === 0} />)}
        </Stagger>
      )}
    </Container>
  );
}
