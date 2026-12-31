import type { Metadata, MetadataRoute } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { cache } from "react";
import type { ContactDetails } from "./contact-details";
import { listCategories } from "./content";
import { productPath } from "./links";
import { photoUrl } from "./photos";
import { listProducts } from "./products";
import { readSetting } from "./settings";
import { getSite } from "./site";

export type Site = { name: string; origin: string };

// The "site_url" setting is the final domain. Until it is set, the address being visited is used.
export const getSeoSite = cache(async (): Promise<Site> => {
  const host = (await headers()).get("host") ?? "localhost";
  const { env } = await getCloudflareContext({ async: true });
  const [{ name }, siteUrl] = await Promise.all([getSite(), readSetting(env.DB, "site_url")]);
  return { name, origin: siteOrigin(siteUrl, host) };
});

export function siteOrigin(siteUrl: string | null, host: string): string {
  if (siteUrl) return new URL(siteUrl).origin;
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${isLocal ? "http" : "https"}://${host}`;
}

type PageSeo = {
  /** Without the site name, which is added. Leave out on the home page. */
  title?: string;
  description: string;
  /** The page's own address, such as "/furniture/sofas". */
  path: string;
  /** Photo key for the preview that WhatsApp and others show. */
  photo?: string;
  /** false keeps the page out of search results. */
  index?: boolean;
};

export async function pageMetadata(page: PageSeo): Promise<Metadata> {
  return buildMetadata(await getSeoSite(), page);
}

export function buildMetadata(site: Site, { title, description, path, photo, index = true }: PageSeo): Metadata {
  const fullTitle = title ? `${title} | ${site.name}` : site.name;
  const url = new URL(path, site.origin).href;
  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: site.name,
      locale: "en_IN",
      type: "website",
      ...(photo && { images: [new URL(photoUrl(photo, 1600), site.origin).href] }),
    },
    ...(!index && { robots: { index: false } }),
  };
}

// Phone and address appear once they are filled in on the admin's contact screen.
export function businessJsonLd(site: Site, { phone, address }: Pick<ContactDetails, "phone" | "address">) {
  return {
    "@context": "https://schema.org",
    "@type": "FurnitureStore",
    "@id": `${site.origin}/#business`,
    name: site.name,
    url: `${site.origin}/`,
    ...(phone && { telephone: phone.href.replace("tel:", "") }),
    ...(address && {
      address: {
        "@type": "PostalAddress",
        streetAddress: address.replace(/,?\s*\n\s*/g, ", "),
        postalCode: address.match(/\b[1-9]\d{5}\b(?!.*\b[1-9]\d{5}\b)/s)?.[0],
        addressCountry: "IN",
      },
    }),
  };
}

const PAGES = ["/", "/interior", "/furniture", "/furniture/products", "/services", "/contact"];

export async function sitemapEntries(db: D1Database, origin: string): Promise<MetadataRoute.Sitemap> {
  const [interior, furniture, products] = await Promise.all([
    listCategories(db, "interior"),
    listCategories(db, "furniture"),
    listProducts(db),
  ]);
  const paths = [
    ...PAGES,
    ...interior.map((category) => `/interior/${category.slug}`),
    ...furniture.map((category) => `/furniture/${category.slug}`),
    ...products.map(productPath),
  ];
  return paths.map((path) => ({ url: new URL(path, origin).href }));
}
