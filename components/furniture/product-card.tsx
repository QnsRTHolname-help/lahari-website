import Link from "next/link";
import { productPath } from "../../lib/links";
import { formatRupees } from "../../lib/money";
import type { Product } from "../../lib/products";
import { AddButton } from "../cart/add-button";
import { Photo } from "./photo";
import { SampleMark } from "./sample-mark";

export function ProductCard({ product, eager }: { product: Product; eager: boolean }) {
  return (
    <li data-product data-testid="product-card" className="flex flex-col">
      <Link href={productPath(product)} className="group block">
        <span className="relative block overflow-hidden">
          <Photo photo={product.photo} eager={eager} sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 50vw, 100vw"
            className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
          {product.isPlaceholder && <span className="absolute left-3 top-3"><SampleMark /></span>}
        </span>
        <span className="mt-3 block text-xl font-semibold">{product.name}</span>
        <span className="block">{product.tag}</span>
      </Link>
      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
        <p className="text-xl font-semibold tabular-nums">{formatRupees(product.price)}</p>
        <AddButton id={product.id} name={product.name} />
      </div>
    </li>
  );
}
