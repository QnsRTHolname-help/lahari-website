import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";
import { listCategories } from "./content";
import { listInteriorWorks } from "./interior";
import { readPageContent } from "./page-content";
import { readSetting } from "./settings";

// Everything the interior page shows. Cached for one request, because the page and its metadata both need it.
export const loadInteriorPage = cache(async () => {
  const { env } = await getCloudflareContext({ async: true });
  const [text, categories, works, whatsappNumber] = await Promise.all([
    readPageContent(env.DB, "interior"),
    listCategories(env.DB, "interior"),
    listInteriorWorks(env.DB),
    readSetting(env.DB, "whatsapp_number"),
  ]);
  return { text, rooms: categories.map(({ slug, name, photo }) => ({ slug, name, photo })), works, whatsappNumber };
});
