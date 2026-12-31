import Link from "next/link";
import type { Site } from "../lib/site";
import { ChatButton } from "./chat-button";
import { Container } from "./container";
import { JointDivider } from "./joint-divider";
import { Wordmark } from "./wordmark";

export function SiteFooter({ site }: { site: Site }) {
  return (
    <footer className="mt-20 lg:mt-28">
      <JointDivider />
      <div className="on-dark bg-walnut text-cream">
        <Container className="grid gap-12 py-14 lg:grid-cols-[1.6fr_1fr] lg:py-20">
          <div>
            <p className="max-w-[16ch] font-display text-[2.75rem] leading-[1.05] text-balance lg:text-6xl">{site.tagline}</p>
            <ChatButton href={site.chatHref} label={site.chatLabel} className="mt-8" />
          </div>
          <nav aria-label="Footer">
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
          {/* On cream, so a dark logo with a clear background still shows. */}
          <Wordmark site={site} className="footer-logo" />
        </Container>
      </div>
    </footer>
  );
}
