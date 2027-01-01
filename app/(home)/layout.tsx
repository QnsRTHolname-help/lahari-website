import type { ReactNode } from "react";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import "../globals.css";
import { SiteTracker } from "../(main)/site-tracker";

// Both OFL. next/font downloads them at build time and serves them from our own domain.
const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-bricolage" });
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson", adjustFontFallback: false });

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh bg-cream font-sans text-ink">
        {children}
        <SiteTracker />
      </body>
    </html>
  );
}
