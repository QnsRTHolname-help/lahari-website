import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NavItem } from "./nav";
import { readPageContent } from "./page-content";
import { readSetting } from "./settings";
import { whatsappLink } from "./whatsapp";

export type Site = {
  name: string;
  /** A photo key, or "" to show the name in type. */
  logo: string;
  tagline: string;
  intro: string;
  nav: NavItem[];
  chatHref: string;
  chatLabel: string;
  missingTitle: string;
  missingText: string;
};

// What every page's shell needs. Cached, so the layout and page share one read per request.
export const getSite = cache(async (): Promise<Site> => {
  const { env } = await getCloudflareContext({ async: true });
  const [name, number, words] = await Promise.all([
    readSetting(env.DB, "site_name"),
    readSetting(env.DB, "whatsapp_number"),
    readPageContent(env.DB, "shared"),
  ]);
  if (name === null) throw new Error("Missing setting: site_name");
  return {
    name,
    logo: words.site_logo,
    tagline: words.tagline,
    intro: words.intro,
    nav: [
      { href: "/interior", label: words.nav_interior },
      { href: "/furniture", label: words.nav_furniture },
      { href: "/services", label: words.nav_services },
      { href: "/contact", label: words.nav_contact },
    ],
    chatHref: whatsappLink(number, words.chat_message),
    chatLabel: words.chat_button,
    missingTitle: words.missing_title,
    missingText: words.missing_text,
  };
});
