import type { Metadata } from "next";
import Link from "next/link";
import { Intro } from "../../../components/furniture/intro";
import styles from "../../../components/furniture/intro.module.css";
import { ButtonLink } from "../../../components/button";
import { Container } from "../../../components/container";
import { PhotoFrame } from "../../../components/photo-frame";
import { listCategories } from "../../../lib/content";
import { database } from "../../../lib/database";
import { readPageContent } from "../../../lib/page-content";

export async function generateMetadata(): Promise<Metadata> {
  const { furniture_search_text } = await readPageContent(await database(), "furniture");
  return { title: "Furniture", description: furniture_search_text };
}

export default async function FurniturePage() {
  const db = await database();
  const [words, categories] = await Promise.all([
    readPageContent(db, "furniture"),
    listCategories(db, "furniture"),
  ]);
  return (
    <>
      <Intro title={words.furniture_title} text={words.furniture_text} button={words.furniture_categories_button}
        photos={categories.map((category) => category.photo)} />
      <section id="categories" aria-label="Categories" className="scroll-mt-18 pt-14 lg:scroll-mt-22">
        <Container>
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
          {categories.map(({ slug, name, photo }) => (
            <li key={slug} className={styles.card}>
              <Link href={`/furniture/${slug}`} className="card block">
                <PhotoFrame photo={photo} alt="" sizes="(min-width: 40rem) 50vw, 100vw" />
                <span className="flex min-h-12 items-center justify-between px-2 pt-3 font-display text-heading font-semibold">
                  {name} <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/furniture/products" variant="secondary" className="mt-10 max-sm:w-full">
          {words.furniture_products_button}
        </ButtonLink>
        </Container>
      </section>
    </>
  );
}
