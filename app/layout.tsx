import type { ReactNode } from "react";
import "./globals.css";
import { SiteTracker } from "./site-tracker";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh bg-cream text-ink">
        {children}
        <SiteTracker />
      </body>
    </html>
  );
}
