import Link from "next/link";
import type { Product } from "../../lib/products";
import { ProductCard } from "./product-card";

export function ProductList({ title, products }: { title: string; products: Product[] }) {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="mb-6 text-3xl font-semibold">{title}</h1>
      {products.length === 0 ? (
        <p>
          There are no products here yet.{" "}
          <Link href="/furniture/products" className="underline underline-offset-4">See all products</Link>
        </p>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product, index) => <ProductCard key={product.id} product={product} eager={index === 0} />)}
        </ul>
      )}
    </main>
  );
}
