import Link from "next/link";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { ButtonLink, chipClass } from "../../components/button";
import { Card } from "../../components/card";
import { ChatButton } from "../../components/chat-button";
import { Container } from "../../components/container";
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

  const half = "(min-width: 64rem) 55vw, 100vw";

  return (
    <>
      <Container className="pt-6 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-x-12 lg:pt-12">
        <h1 className="max-w-[14ch] font-display text-[3.125rem] leading-none text-balance lg:text-8xl">{tagline}</h1>
        <div className="mt-4">
          <p className="max-w-[36ch] text-balance">{intro}</p>
        </div>
      </Container>

      {/* The two halves of the business, locked together: stacked on a phone, side by side on a desktop. */}
      <Container className="mt-8 lg:mt-12">
        <div className="lock">
          {room && (
            <Link href="/interior" className="lock-half">
              <PhotoFrame photo={room.photo} alt="" tail="bottom" desktop={{ tail: "right" }} priority sizes={half} className="lock-photo" />
              <span className="lock-label">Interior</span>
            </Link>
          )}
          {furniture[0] && (
            <Link href="/furniture" className="lock-half">
              <PhotoFrame photo={furniture[0].photo} alt="" socket="top" desktop={{ socket: "left" }} priority sizes={half} className="lock-photo" />
              <span className="lock-label">Furniture</span>
            </Link>
          )}
        </div>
      </Container>

      <Container className="mt-16 lg:mt-24">
        <h2 className="font-display text-4xl leading-tight lg:text-5xl">Furniture</h2>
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
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {products.map(({ tag, name, photo, price }) => (
            <Card key={tag} title={name} photo={photo} badge={`₹${price.toLocaleString("en-IN")}`} sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw">
              <p className="text-ink-soft">Sample, {tag}</p>
            </Card>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/furniture/products">See all furniture</ButtonLink>
          <ButtonLink href="/interior" variant="secondary">
            See interior work
          </ButtonLink>
          <ChatButton href={chatHref} label={chatLabel} />
        </div>
      </Container>
    </>
  );
}
