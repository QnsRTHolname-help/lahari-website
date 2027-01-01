import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Cormorant_Garamond } from "next/font/google";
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
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson", adjustFontFallback: false });

const display = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], weight: "600", variable: "--font-cormorant" });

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
    <html lang="en-IN" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh bg-cream font-sans text-ink">
        {children}
        <JsonLd data={businessJsonLd(await getSeoSite())} />
        <SiteTracker />
      </body>
    </html>
  );
}
