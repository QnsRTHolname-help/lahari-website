import Link from "next/link";
import type { Site } from "../lib/site";
import { ChatButton } from "./chat-button";
import { Wordmark } from "./wordmark";

export function SiteFooter({ site }: { site: Site }) {
  return (
    <footer className="on-dark mt-16 bg-ink text-cream lg:mt-24">
      <div className="page grid-12 gap-y-8 py-12 lg:py-20">
        <div className="col-span-full lg:col-span-7">
          {/* On cream, so a dark logo with a clear background still shows. */}
          {site.logo ? (
            <Wordmark site={site} className="footer-logo" />
          ) : (
            <p className="font-display text-heading font-semibold text-balance">{site.name}</p>
          )}
          <p className="mt-4 text-sand">{site.tagline}</p>
          <ChatButton href={site.chatHref} label={site.chatLabel} className="mt-8" />
        </div>
        <nav aria-label="Footer" className="col-span-full lg:col-span-4 lg:col-start-9">
          <ul className="grid grid-cols-2 gap-x-6">
            {site.nav.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="footer-link">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
