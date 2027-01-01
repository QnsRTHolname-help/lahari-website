import type { ReactNode } from "react";
import { getSite } from "../lib/site";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Header, page and footer for the public site. The admin panel does not use it. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const site = await getSite();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader site={site} />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter site={site} />
    </div>
  );
}
