import type { MetadataRoute } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getSite, sitemapEntries } from "../lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { origin } = await getSite();
  const { env } = await getCloudflareContext({ async: true });
  return sitemapEntries(env.DB, origin);
}
