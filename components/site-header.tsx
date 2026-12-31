import { ChatButton } from "./chat-button";
import { CartLink } from "./cart-link";
import { Container } from "./container";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { Wordmark } from "./wordmark";

export function SiteHeader({ name, chatHref }: { name: string; chatHref: string }) {
  return (
    <header className="sticky top-0 z-10 bg-cream" style={{ viewTransitionName: "site-header" }}>
      <Container className="flex h-18 items-center justify-between gap-4 lg:h-22">
        <Wordmark name={name} />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <NavLinks className="nav-link" />
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <CartLink />
          <ChatButton href={chatHref} label="WhatsApp" className="max-lg:hidden" />
          <MobileMenu>
            <ChatButton href={chatHref} className="w-full" />
          </MobileMenu>
        </div>
      </Container>
    </header>
  );
}
