import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { readSetting } from "./settings";
import { whatsappLink } from "./whatsapp";

async function requireSetting(db: D1Database, key: string): Promise<string> {
  const value = await readSetting(db, key);
  if (value === null) throw new Error(`Missing setting: ${key}`);
  return value;
}

// What every page's shell needs. Cached, so the layout and page share one read per request.
export const getSite = cache(async () => {
  const { env } = await getCloudflareContext({ async: true });
  const [name, tagline, intro, number] = await Promise.all([
    requireSetting(env.DB, "site_name"),
    requireSetting(env.DB, "tagline"),
    requireSetting(env.DB, "intro"),
    readSetting(env.DB, "whatsapp_number"),
  ]);
  return { name, tagline, intro, chatHref: whatsappLink(number, `Hi ${name}, I have a question.`) };
});
