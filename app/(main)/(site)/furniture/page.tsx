import { Intro } from "../../../../site/components/furniture/intro";
import { ButtonLink } from "../../../../site/components/button";
import { Card } from "../../../../site/components/card";
import { Container } from "../../../../site/components/container";
import { Stagger } from "../../../../site/components/stagger";
import { listCategories } from "../../../../site/lib/content";
import { database } from "../../../../site/lib/database";
import { readPageContent } from "../../../../site/lib/page-content";
import { pageMetadata } from "../../../../site/lib/seo";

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
      <section id="categories" aria-label="Categories" className="scroll-mt-18 section lg:scroll-mt-22">
        <Container>
          <Stagger as="ul" className="grid-12 gap-y-6">
            {categories.map(({ slug, name, photo }) => (
              <li key={slug} className="col-span-full sm:col-span-2 lg:col-span-3">
                <Card title={name} photo={photo} href={`/furniture/${slug}`} sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw" />
              </li>
            ))}
          </Stagger>
          <ButtonLink href="/furniture/products" variant="secondary" className="mt-10 max-sm:w-full">
            {words.furniture_products_button}
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
