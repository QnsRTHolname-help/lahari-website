import Link from "next/link";
import type { Product } from "../../lib/products";
import { Container } from "../container";
import { ProductCard } from "./product-card";

export function ProductList({ title, products }: { title: string; products: Product[] }) {
  return (
    <Container className="py-8">
      <h1 className="mb-6 font-display text-4xl leading-tight">{title}</h1>
      {products.length === 0 ? (
        <p>
          There are no products here yet.{" "}
          <Link href="/furniture/products" className="inline-flex min-h-12 items-center underline underline-offset-4">See all products</Link>
        </p>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </ul>
      )}
    </Container>
  );
}
