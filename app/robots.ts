import type { MetadataRoute } from "next";
import { getSite } from "../lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { origin } = await getSite();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${origin}/sitemap.xml`,
  };
}
