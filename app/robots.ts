import type { MetadataRoute } from "next";
import { getSeoSite } from "../lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { origin } = await getSeoSite();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${origin}/sitemap.xml`,
  };
}
