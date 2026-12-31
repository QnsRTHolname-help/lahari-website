import { productPath } from "../../lib/links";
import { formatRupees } from "../../lib/money";
import type { Product } from "../../lib/products";
import { AddButton } from "../cart/add-button";
import { Card } from "../card";
import { SampleMark } from "./sample-mark";

export function ProductCard({ product }: { product: Product }) {
  return (
    <li data-product data-testid="product-card">
      <Card title={product.name} photo={product.photo} href={productPath(product)} badge={formatRupees(product.price)}
        sizes="(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw">
        <div className="mt-2 flex items-center justify-between gap-3">
          <p>{product.tag} {product.isPlaceholder && <SampleMark />}</p>
          {/* Above the card's link, which covers the whole card. */}
          <AddButton id={product.id} name={product.name} tag={product.tag} className="z-1" />
        </div>
      </Card>
    </li>
  );
}
