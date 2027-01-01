import type { Site } from "../lib/site";
import { ChatButton } from "./chat-button";
import { CartLink } from "./cart-link";
import { Container } from "./container";
import { HeaderBar } from "./header-bar";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { Wordmark } from "./wordmark";

export function SiteHeader({ site }: { site: Site }) {
  return (
    <HeaderBar>
      <Container className="flex h-15 items-center justify-between gap-2 max-lg:px-4 lg:h-19 lg:gap-4">
        <Wordmark site={site} />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <NavLinks items={site.nav} className="nav-link" />
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <CartLink />
          <ChatButton href={site.chatHref} label={site.chatLabel} variant="secondary" className="max-lg:hidden" />
          <MobileMenu items={site.nav}>
            <ChatButton href={site.chatHref} label={site.chatLabel} className="w-full" />
          </MobileMenu>
        </div>
      </Container>
    </HeaderBar>
  );
}
