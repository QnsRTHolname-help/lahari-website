import Link from "next/link";
import { Intro } from "../../../components/furniture/intro";
import styles from "../../../components/furniture/intro.module.css";
import { ButtonLink } from "../../../components/button";
import { Container } from "../../../components/container";
import { PhotoFrame } from "../../../components/photo-frame";
import { listCategories } from "../../../lib/content";
import { database } from "../../../lib/database";
import { readPageContent } from "../../../lib/page-content";
import { pageMetadata } from "../../../lib/seo";

export async function generateMetadata() {
  const db = await database();
  const [text, categories] = await Promise.all([readPageContent(db, "furniture"), listCategories(db, "furniture")]);
  return pageMetadata({
    title: "Furniture",
    description: text.furniture_search_text,
    path: "/furniture",
    photo: categories[0]?.photo,
  });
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
      <section id="categories" aria-label="Categories" className="section scroll-mt-0">
        <Container>
        <ul className="grid-12 gap-y-8">
          {categories.map(({ slug, name, photo }) => (
            <li key={slug} className={`${styles.card} col-span-full sm:col-span-2 lg:col-span-6`}>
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
