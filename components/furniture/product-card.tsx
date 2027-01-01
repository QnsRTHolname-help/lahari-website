import { productPath } from "../../lib/links";
import { formatRupees } from "../../lib/money";
import type { Product } from "../../lib/products";
import { AddButton } from "../cart/add-button";
import { Card } from "../card";
import { SampleMark } from "./sample-mark";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  return (
    <li data-product data-testid="product-card" className="relative col-span-full sm:col-span-2 lg:col-span-4 xl:col-span-3">
      {product.isPlaceholder && <SampleMark className="pointer-events-none absolute left-6 top-6 z-1" />}
      <Card title={product.name} photo={product.photo} href={productPath(product)} badge={formatRupees(product.price)} priority={priority}
        sizes="(min-width: 80rem) 25vw, (min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw">
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="whitespace-nowrap text-cocoa">{product.tag}</p>
          {/* Above the card's link, which covers the whole card. The quieter button, so a list has no row of filled ones. */}
          <AddButton id={product.id} name={product.name} tag={product.tag} variant="secondary" className="z-1" />
        </div>
      </Card>
    </li>
  );
}
