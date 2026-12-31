import type { ReactNode } from "react";
import { CartLink } from "../../../components/cart/cart-link";
import { CategoryBar } from "../../../components/furniture/category-bar";
import { listCategories } from "../../../lib/content";
import { database } from "../../../lib/database";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const categories = await listCategories(await database(), "furniture");
  return (
    <>
      <div className="sticky top-0 z-20 flex items-center gap-2 border-b border-ink/15 bg-cream py-2 pl-5 pr-3">
        <CategoryBar categories={categories.map(({ slug, name }) => ({ slug, name }))} />
        <CartLink />
      </div>
      {children}
    </>
  );
}
