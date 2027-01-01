import type { Metadata } from "next";
import { HomeMotion } from "../../components/home/home-motion";
import { Intro } from "../../components/home/intro";
import { Closing, FurnitureGallery, Hero, Interiors, Statement, Transformation } from "../../components/home/sections";
import { listCategories } from "../../lib/content";
import { database } from "../../lib/database";
import { readPageContent } from "../../lib/page-content";
import { pageMetadata } from "../../lib/seo";
import { readSetting } from "../../lib/settings";
import { whatsappLink } from "../../lib/whatsapp";
import "../../components/home/home.css";

export async function generateMetadata(): Promise<Metadata> {
  const text = await readPageContent(await database(), "home");
  return pageMetadata({ description: text.home_search_text, path: "/", photo: text.home_hero_photo });
}

export default async function Home() {
  const db = await database();
  const [text, number, rooms, furniture] = await Promise.all([
    readPageContent(db, "home"),
    readSetting(db, "whatsapp_number"),
    listCategories(db, "interior"),
    listCategories(db, "furniture"),
  ]);

  return (
    <>
      <Intro welcome={text.home_welcome} skip={text.home_skip} photo={text.home_hero_photo} />
      <HomeMotion>
        <Hero
          title={text.home_hero_title}
          text={text.home_hero_text}
          link={{ href: "/interior#planner", label: text.home_plan_button }}
          photo={text.home_hero_photo}
          alt={text.home_hero_alt}
        />
        <Statement text={text.home_statement_text} />
        <Transformation
          title={text.home_story_title}
          note={text.home_story_note}
          captions={[
            text.home_step_1,
            text.home_step_2,
            text.home_step_3,
            text.home_step_4,
            text.home_step_5,
            text.home_step_6,
            text.home_step_7,
            text.home_step_8,
            text.home_step_9,
          ]}
        />
        {/* The first four of each, in the admin's order. */}
        {rooms.length > 0 && <Interiors title={text.home_interior_title} more={text.home_interior_button} rooms={rooms.slice(0, 4)} />}
        {furniture.length > 0 && <FurnitureGallery title={text.home_furniture_title} categories={furniture.slice(0, 4)} />}
        <Closing title={text.home_closing_title} button={text.home_closing_button} href={whatsappLink(number, text.home_whatsapp_message)} />
      </HomeMotion>
    </>
  );
}
