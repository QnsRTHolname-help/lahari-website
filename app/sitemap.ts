import type { MetadataRoute } from "next";
import { getSeoSite, sitemapEntries } from "../lib/seo";
import { database } from "../lib/database";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { origin } = await getSeoSite();
  const db = await database();
  return sitemapEntries(db, origin);
}
