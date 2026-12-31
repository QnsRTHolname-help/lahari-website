import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { HomeMotion } from "../components/home/home-motion";
import { Intro } from "../components/home/intro";
import { Closing, FurnitureGallery, Hero, Interiors, Statement, Transformation } from "../components/home/sections";
import { SiteFooter } from "../components/site-footer";
import { serif } from "../components/serif";
import { SiteHeader } from "../components/site-header";
import { listCategories } from "../lib/content";
import { photoUrl } from "../lib/photos";
import { readSetting, readSettings } from "../lib/settings";
import { whatsappUrl } from "../lib/whatsapp";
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
  const [setting, rooms, furniture] = await Promise.all([
    readSettings(env.DB),
    listCategories(env.DB, "interior"),
    listCategories(env.DB, "furniture"),
  ]);
  // The four main ones are the first four in the admin's order.
  return { setting, rooms: rooms.slice(0, 4), furniture: furniture.slice(0, 4) };
}

export default async function Home() {
  const { setting, rooms, furniture } = await getContent();
  const siteName = setting("site_name");
  const hero = setting("hero_photo");

  return (
    <div className={serif.variable}>
      <Intro
        welcome={setting("intro_welcome")}
        question={setting("intro_question")}
        skip={setting("intro_skip")}
        backdrop={photoUrl(hero, 800)}
        choices={[
          { label: setting("intro_interior"), href: "/interior", photo: photoUrl(rooms[2]?.photo ?? hero, 800) },
          { label: setting("intro_furniture"), href: "/furniture", photo: photoUrl(furniture[0]?.photo ?? hero, 800) },
          { label: setting("intro_both"), photo: photoUrl(hero, 800) },
        ]}
      />
      <HomeMotion>
        <div className="home-bar">
          <SiteHeader siteName={siteName} />
        </div>
        <main>
          <Hero title={setting("hero_title")} photo={hero} alt={setting("hero_alt")} />
          <Statement text={setting("statement_text")} />
          <Transformation title={setting("story_title")} note={setting("room_note")} captions={Array.from({ length: 9 }, (_, i) => setting(`step_${i + 1}`))} />
          {rooms.length > 0 && <Interiors title={setting("interior_title")} more={setting("see_all_work")} rooms={rooms} />}
          {furniture.length > 0 && <FurnitureGallery title={setting("furniture_title")} categories={furniture} />}
          <Closing
            title={setting("closing_title")}
            button={setting("closing_button")}
            href={whatsappUrl(setting("whatsapp_number"), setting("whatsapp_message"))}
          />
        </main>
        <SiteFooter siteName={siteName} tagline={setting("tagline")} />
      </HomeMotion>
    </div>
  );
}
