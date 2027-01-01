import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Hero } from "../../components/home/hero";
import { HomeMotion } from "../../components/home/home-motion";
import { Intro } from "../../components/home/intro";
import { Closing, FurnitureGallery, Interiors, Services, Statement, Transformation } from "../../components/home/sections";
import { SiteFooter } from "../../components/site-footer";
import { serif } from "../../components/serif";
import { SiteHeader } from "../../components/site-header";
import { listCategories, listServices } from "../../lib/content";
import { readSettings } from "../../lib/settings";
import { database } from "../../site/lib/database";
import { pageMetadata } from "../../site/lib/seo";
import { readSetting } from "../../site/lib/settings";
import { getSite } from "../../site/lib/site";
import { whatsappUrl } from "../../lib/whatsapp";
import "./home.css";

// D1 is read on each request, never at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { intro } = await getSite();
  return pageMetadata({ description: intro, path: "/" });
}

async function getContent() {
  const { env } = await getCloudflareContext({ async: true });
  // The name and number are the ones the admin edits, shared with the rest of the site.
  const [{ name }, number, setting, rooms, furniture, services] = await Promise.all([
    getSite(),
    database().then((db) => readSetting(db, "whatsapp_number")),
    readSettings(env.DB),
    listCategories(env.DB, "interior"),
    listCategories(env.DB, "furniture"),
    listServices(env.DB),
  ]);
  // The four main ones are the first four in the admin's order.
  if (number === null) throw new Error("Missing setting: whatsapp_number");
  return { siteName: name, number, setting, rooms: rooms.slice(0, 4), furniture: furniture.slice(0, 4), services };
}

export default async function Home() {
  const { siteName, number, setting, rooms, furniture, services } = await getContent();
  const hero = setting("hero_photo");
  const whatsapp = whatsappUrl(number, setting("whatsapp_message"));

  return (
    <div className={serif.variable}>
      <Intro welcome={setting("intro_welcome")} skip={setting("intro_skip")} />
      <HomeMotion>
        <div className="home-bar">
          <SiteHeader siteName={siteName} />
        </div>
        <main>
          <Hero
            title={setting("hero_title")}
            text={setting("hero_text")}
            cta={{ label: setting("hero_cta"), href: whatsapp }}
            more={setting("hero_more")}
            photo={hero}
            alt={setting("hero_alt")}
            ring={[...new Set([...rooms, ...furniture].map((category) => category.photo))]}
          />
          <Statement text={setting("statement_text")} />
          <Transformation title={setting("story_title")} note={setting("room_note")} captions={Array.from({ length: 9 }, (_, i) => setting(`step_${i + 1}`))} />
          {rooms.length > 0 && <Interiors title={setting("interior_title")} more={setting("see_all_work")} rooms={rooms} />}
          {furniture.length > 0 && <FurnitureGallery title={setting("furniture_title")} categories={furniture} />}
          {services.length > 0 && <Services title={setting("services_title")} services={services} />}
          <Closing
            title={setting("closing_title")}
            button={setting("closing_button")}
            href={whatsapp}
          />
        </main>
        <SiteFooter siteName={siteName} tagline={setting("tagline")} />
      </HomeMotion>
    </div>
  );
}
