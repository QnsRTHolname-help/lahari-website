import type { Metadata } from "next";
import Link from "next/link";
import { Intro } from "../../../components/furniture/intro";
import styles from "../../../components/furniture/intro.module.css";
import { ButtonLink } from "../../../components/button";
import { Container } from "../../../components/container";
import { PhotoFrame } from "../../../components/photo-frame";
import { listCategories } from "../../../lib/content";
import { database } from "../../../lib/database";
import { readSetting } from "../../../lib/settings";

export const metadata: Metadata = { title: "Furniture" };

export default async function FurniturePage() {
  const db = await database();
  const [title, text, categories] = await Promise.all([
    readSetting(db, "furniture_title"),
    readSetting(db, "furniture_text"),
    listCategories(db, "furniture"),
  ]);
  return (
    <>
      <Intro title={title ?? "Furniture"} text={text ?? ""} photos={categories.map((category) => category.photo)} />
      <section id="categories" aria-label="Categories" className="scroll-mt-18 pt-14 lg:scroll-mt-22">
        <Container>
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
          {categories.map(({ slug, name, photo }) => (
            <li key={slug} className={styles.card}>
              <Link href={`/furniture/${slug}`} className="block">
                <PhotoFrame photo={photo} alt="" sizes="(min-width: 40rem) 50vw, 100vw" />
                <span className="flex min-h-12 items-center justify-between text-2xl font-semibold">
                  {name} <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/furniture/products" variant="secondary" className="mt-10 max-sm:w-full">
          See all products
        </ButtonLink>
        </Container>
      </section>
    </>
  );
}
