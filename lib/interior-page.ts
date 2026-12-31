import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";
import { listCategories } from "./content";
import { listInteriorWorks } from "./interior";
import { readPageContent } from "./page-content";
import { readSetting } from "./settings";

// Everything /interior and /interior/<slug> show, or null when the category is unknown or hidden.
// Cached for one request, because the page and its metadata both need it.
export const loadInteriorPage = cache(async (slug: string | null) => {
  const { env } = await getCloudflareContext({ async: true });
  const [text, categories, works, whatsappNumber] = await Promise.all([
    readPageContent(env.DB, "interior"),
    listCategories(env.DB, "interior"),
    listInteriorWorks(env.DB, slug),
    readSetting(env.DB, "whatsapp_number"),
  ]);
  const current = slug === null ? null : categories.find((category) => category.slug === slug);
  return current === undefined ? null : { text, categories, current, works, whatsappNumber };
});
