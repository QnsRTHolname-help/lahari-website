import type { Metadata } from "next";
import Link from "next/link";
import { Intro } from "../../components/furniture/intro";
import styles from "../../components/furniture/intro.module.css";
import { Photo } from "../../components/furniture/photo";
import { listCategories } from "../../lib/content";
import { database } from "../../lib/database";
import { readSetting } from "../../lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Furniture" };

export default async function FurniturePage() {
  const db = await database();
  const [title, text, categories] = await Promise.all([
    readSetting(db, "furniture_title"),
    readSetting(db, "furniture_text"),
    listCategories(db, "furniture"),
  ]);
  return (
    <main>
      <Intro title={title ?? "Furniture"} text={text ?? ""} photos={categories.map((category) => category.photo)} />
      <section id="categories" aria-label="Categories" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
        <ul className="grid gap-6 sm:grid-cols-2">
          {categories.map(({ slug, name, photo }) => (
            <li key={slug} className={styles.card}>
              <Link href={`/furniture/${slug}`} className="block">
                <Photo photo={photo} sizes="(min-width: 40rem) 36rem, 100vw"
                  className="aspect-[4/3] w-full object-cover [clip-path:polygon(0_0,100%_4%,100%_100%,0_96%)]" />
                <span className="flex min-h-12 items-center justify-between text-2xl font-semibold">
                  {name} <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/furniture/products"
          className="mt-10 flex min-h-12 items-center justify-center border border-ink px-6 font-semibold">
          See all products
        </Link>
      </section>
    </main>
  );
}
