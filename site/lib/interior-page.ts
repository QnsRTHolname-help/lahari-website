import { cache } from "react";
import { listCategories } from "./content";
import { listInteriorWorks } from "./interior";
import { readPageContent } from "./page-content";
import { readSetting } from "./settings";
import { database } from "./database";

// Everything the interior page shows. Cached for one request, because the page and its metadata both need it.
export const loadInteriorPage = cache(async () => {
  const db = await database();
  const [text, categories, works, whatsappNumber] = await Promise.all([
    readPageContent(db, "interior"),
    listCategories(db, "interior"),
    listInteriorWorks(db),
    readSetting(db, "whatsapp_number"),
  ]);
  return { text, rooms: categories.map(({ slug, name, photo }) => ({ slug, name, photo })), works, whatsappNumber };
});
