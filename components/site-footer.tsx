import Link from "next/link";
import type { ReactNode } from "react";
import { NAV_LINKS } from "./nav-links";

export function SiteFooter({ siteName, tagline, children }: { siteName: string; tagline: string; children?: ReactNode }) {
  return (
    <footer className="bg-ink text-cream">
      <div className="page py-12 lg:flex lg:justify-between lg:gap-12">
        <div>
          <p className="font-display text-heading font-semibold text-balance">{siteName}</p>
          <p className="mt-4 text-sand">{tagline}</p>
        </div>
        <nav aria-label="Footer" className="mt-8 lg:mt-0">
          <ul className="grid grid-cols-2 gap-x-6">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="flex min-h-12 items-center underline underline-offset-4 transition-colors hover:text-sand focus-visible:outline-cream">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {children}
    </footer>
  );
}
