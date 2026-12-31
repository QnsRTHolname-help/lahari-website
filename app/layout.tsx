import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JsonLd } from "../components/json-ld";
import { businessJsonLd, getSite } from "../lib/seo";
import "./globals.css";
import "./transitions.css";

export async function generateMetadata(): Promise<Metadata> {
  const { name, origin } = await getSite();
  return { metadataBase: new URL(origin), title: { default: name, template: `%s | ${name}` } };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh bg-cream text-ink">
        {children}
        <JsonLd data={businessJsonLd(await getSite())} />
      </body>
    </html>
  );
}
