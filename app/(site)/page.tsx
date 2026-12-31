import Link from "next/link";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { ButtonLink, chipClass } from "../../components/button";
import { Card } from "../../components/card";
import { ChatButton } from "../../components/chat-button";
import { Container } from "../../components/container";
import { Divider } from "../../components/divider";
import { PhotoFrame } from "../../components/photo-frame";
import { listCategories } from "../../lib/content";
import { getSite } from "../../lib/site";

type Product = { tag: string; name: string; photo: string; price: number };

// A sample of the look, for approval. Step 4 of docs/plan.md replaces this page.
export default async function Home() {
  const { env } = await getCloudflareContext({ async: true });
  const [{ tagline, intro, chatHref, chatLabel }, rooms, furniture, { results: products }] = await Promise.all([
    getSite(),
    listCategories(env.DB, "interior"),
    listCategories(env.DB, "furniture"),
    env.DB.prepare("SELECT tag, name, photo, price FROM products WHERE visible = 1 AND tag LIKE '%-002' ORDER BY id").all<Product>(),
  ]);
  const room = rooms.find(({ slug }) => slug === "living-hall") ?? rooms[0];

  return (
    <>
      <Container className="pt-8 lg:pt-16">
        <h1 className="max-w-[14ch] text-display lg:text-display-wide">{tagline}</h1>
        <p className="mt-4">{intro}</p>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row">
          <ButtonLink href="/furniture">See furniture</ButtonLink>
          <ButtonLink href="/interior" variant="secondary">
            See interior work
          </ButtonLink>
        </div>
        {room && (
          <PhotoFrame photo={room.photo} alt={room.name} priority sizes="(min-width: 75rem) 71rem, 100vw" className="mt-12 aspect-[4/5] sm:aspect-[16/9]" />
        )}
      </Container>

      <Container className="mt-16 lg:mt-24">
        <h2 className="text-heading lg:text-display">Furniture</h2>
        <ul className="mt-6 flex flex-wrap gap-2">
          <li>
            <Link href="/furniture/products" className={chipClass()} aria-current="true">
              All products
            </Link>
          </li>
          {furniture.map(({ slug, name }) => (
            <li key={slug}>
              <Link href={`/furniture/${slug}`} className={chipClass()}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {products.map(({ tag, name, photo, price }) => (
            <Card key={tag} title={name} photo={photo} badge={`₹${price.toLocaleString("en-IN")}`} sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw">
              <p className="text-cocoa">Sample, {tag}</p>
            </Card>
          ))}
        </div>
        <div className="my-16">
          <Divider />
        </div>
        <ChatButton href={chatHref} label={chatLabel} className="btn-large w-full sm:w-auto" />
      </Container>
    </>
  );
}
