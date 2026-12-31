import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import Link from "next/link";
import { ChatButton } from "../../components/chat-button";
import { RoomStory } from "../../components/home/room-story";
import type { Category, CategoryKind } from "../../lib/content";
import { readHome } from "../../lib/home";
import { photoSrcSet, photoUrl } from "../../lib/photos";
import { pageMetadata } from "../../lib/seo";
import { readSetting } from "../../lib/settings";
import { whatsappLink } from "../../lib/whatsapp";

// D1 is read on each request, never at build time.
export const dynamic = "force-dynamic";

async function database(): Promise<D1Database> {
  return (await getCloudflareContext({ async: true })).env.DB;
}

export async function generateMetadata(): Promise<Metadata> {
  const { text } = await readHome(await database());
  return pageMetadata({ description: text.hero_text, path: "/", photo: text.hero_photo });
}

function CategoryLinks({ kind, categories }: { kind: CategoryKind; categories: Category[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {categories.map(({ slug, name, photo }) => (
        <li key={slug}>
          <Link href={`/${kind}/${slug}`} className="block min-h-12">
            {/* eslint-disable-next-line @next/next/no-img-element -- photos are already resized */}
            <img src={photoUrl(photo, 800)} alt="" loading="lazy" decoding="async"
              className="aspect-[4/5] w-full object-cover" />
            <span className="block py-3">{name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Home() {
  const db = await database();
  const [{ text, interior, furniture }, number] = await Promise.all([
    readHome(db),
    readSetting(db, "whatsapp_number"),
  ]);

  return (
    <>
      <section>
        {/* eslint-disable-next-line @next/next/no-img-element -- photos are already resized */}
        <img src={photoUrl(text.hero_photo, 800)} srcSet={photoSrcSet(text.hero_photo)} sizes="100vw" alt=""
          fetchPriority="high" className="h-[70svh] w-full object-cover" />
        <h1>{text.hero_title}</h1>
        <p>{text.hero_text}</p>
      </section>

      <section>
        <h2>{text.interior_title}</h2>
        <p>{text.interior_text}</p>
        <CategoryLinks kind="interior" categories={interior} />
      </section>

      <RoomStory room={text.story_photo} interior={interior.map((c) => c.photo)}
        furniture={furniture.map((c) => c.photo)}>
        <h2>{text.story_title}</h2>
        <p>{text.story_text}</p>
      </RoomStory>

      <section>
        <h2>{text.furniture_title}</h2>
        <p>{text.furniture_text}</p>
        <CategoryLinks kind="furniture" categories={furniture} />
      </section>

      <section>
        <h2>{text.contact_title}</h2>
        <p>{text.contact_text}</p>
        <ChatButton href={whatsappLink(number, text.whatsapp_message)} label="WhatsApp" />
      </section>
    </>
  );
}
