import type { ReactNode } from "react";
import styles from "../../../../components/furniture/category-bar.module.css";
import { Container } from "../../../../components/container";
import { CategoryBar } from "../../../../components/furniture/category-bar";
import { listCategories } from "../../../../lib/content";
import { database } from "../../../../lib/database";

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const categories = await listCategories(await database(), "furniture");
  return (
    <>
      <div className={styles.bar}>
        <Container className="py-2">
          <CategoryBar categories={categories.map(({ slug, name }) => ({ slug, name }))} />
        </Container>
      </div>
      {children}
    </>
  );
}
