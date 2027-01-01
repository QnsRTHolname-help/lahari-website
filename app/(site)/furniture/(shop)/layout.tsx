import type { ReactNode } from "react";
import styles from "../../../../components/furniture/category-bar.module.css";
import { CategoryBar } from "../../../../components/furniture/category-bar";
import { listCategories } from "../../../../lib/content";
import { database } from "../../../../lib/database";
import { readPageContent } from "../../../../lib/page-content";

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
