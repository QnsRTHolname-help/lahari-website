import type { MetadataRoute } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getSeoSite, sitemapEntries } from "../lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { origin } = await getSeoSite();
  const { env } = await getCloudflareContext({ async: true });
  return sitemapEntries(env.DB, origin);
}
