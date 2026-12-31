import type { Metadata, Viewport } from "next";
import { Anek_Latin, Libre_Caslon_Display } from "next/font/google";
import type { ReactNode } from "react";
import { JsonLd } from "../components/json-ld";
import { businessJsonLd, getSeoSite } from "../lib/seo";
import { getSite } from "../lib/site";
import "./globals.css";
import { SiteTracker } from "./site-tracker";
import "./transitions.css";

// Pages read D1 on each request, never at build time.
export const dynamic = "force-dynamic";

// Next.js downloads the fonts at build time and serves them from this site.
const anek = Anek_Latin({ subsets: ["latin"], variable: "--font-anek", display: "swap" });

const caslon = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-caslon", display: "swap" });

export const viewport: Viewport = { themeColor: "#f6f1e7" };

export async function generateMetadata(): Promise<Metadata> {
  const [{ intro }, { name, origin }] = await Promise.all([getSite(), getSeoSite()]);
  return {
    metadataBase: new URL(origin),
    title: { default: name, template: `%s | ${name}` },
    description: intro,
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${anek.variable} ${caslon.variable}`}>
      <body className="min-h-dvh bg-cream text-ink">
        {children}
        <JsonLd data={businessJsonLd(await getSeoSite())} />
        <SiteTracker />
      </body>
    </html>
  );
}
