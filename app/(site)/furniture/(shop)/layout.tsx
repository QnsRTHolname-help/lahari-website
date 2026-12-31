import type { ReactNode } from "react";
import { Container } from "../../../../components/container";
import { CategoryBar } from "../../../../components/furniture/category-bar";
import { listCategories } from "../../../../lib/content";
import { database } from "../../../../lib/database";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const categories = await listCategories(await database(), "furniture");
  return (
    <>
      {/* Sits under the site header, which is 4.5rem tall on a phone and 5.5rem on a desktop. */}
      <div className="sticky top-18 z-9 bg-cream lg:top-22">
        <Container className="py-2">
          <CategoryBar categories={categories.map(({ slug, name }) => ({ slug, name }))} />
        </Container>
      </div>
      {children}
    </>
  );
}
