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
import { readSetting, readSettings } from "../../lib/settings";
import { whatsappUrl } from "../../lib/whatsapp";
import "./home.css";

// D1 is read on each request, never at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { env } = await getCloudflareContext({ async: true });
  const siteName = await readSetting(env.DB, "site_name");
  if (siteName === null) throw new Error("Missing setting: site_name");
  return { title: siteName };
}

async function getContent() {
  const { env } = await getCloudflareContext({ async: true });
  const [setting, rooms, furniture, services] = await Promise.all([
    readSettings(env.DB),
    listCategories(env.DB, "interior"),
    listCategories(env.DB, "furniture"),
    listServices(env.DB),
  ]);
  // The four main ones are the first four in the admin's order.
  return { setting, rooms: rooms.slice(0, 4), furniture: furniture.slice(0, 4), services };
}

export default async function Home() {
  const { setting, rooms, furniture, services } = await getContent();
  const siteName = setting("site_name");
  const hero = setting("hero_photo");
  const whatsapp = whatsappUrl(setting("whatsapp_number"), setting("whatsapp_message"));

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
