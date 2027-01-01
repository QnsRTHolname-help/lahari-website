import type { ReactNode } from "react";
import styles from "../../../../../site/components/furniture/category-bar.module.css";
import { CategoryBar } from "../../../../../site/components/furniture/category-bar";
import { listCategories } from "../../../../../site/lib/content";
import { database } from "../../../../../site/lib/database";
import { readPageContent } from "../../../../../site/lib/page-content";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const db = await database();
  const [words, categories] = await Promise.all([readPageContent(db, "furniture"), listCategories(db, "furniture")]);
  return (
    <>
      <div className={`${styles.bar} glass-float`}>
        <CategoryBar allProducts={words.furniture_all_title}
          categories={categories.map(({ slug, name }) => ({ slug, name }))} />
      </div>
      {children}
    </>
  );
}
