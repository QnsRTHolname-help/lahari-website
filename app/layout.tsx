import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Cormorant_Garamond } from "next/font/google";
import { getSite } from "../lib/site";
import "./globals.css";
import { SiteTracker } from "./site-tracker";

// Pages read D1 on each request, never at build time.
export const dynamic = "force-dynamic";

// Next.js downloads the fonts at build time and serves them from this site.
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson", adjustFontFallback: false });

const display = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], weight: "600", variable: "--font-cormorant" });

export const viewport: Viewport = { themeColor: "#f6f1e7" };

export async function generateMetadata(): Promise<Metadata> {
  const { name, intro } = await getSite();
  return { title: { default: name, template: `%s | ${name}` }, description: intro };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh bg-cream font-sans text-ink">
        {children}
        <SiteTracker />
      </body>
    </html>
  );
}
