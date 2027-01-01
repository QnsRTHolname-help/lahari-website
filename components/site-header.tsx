import Link from "next/link";
import { MobileMenu } from "./mobile-menu";
import { NAV_LINKS } from "./nav-links";

/** The first word of the name is the wordmark; the rest sits under it. */
export function SiteHeader({ siteName }: { siteName: string }) {
  const [first, ...rest] = siteName.split(" ");

  return (
    <header className="page flex items-center justify-between gap-4 py-4">
      <Link href="/" className="flex min-h-12 flex-col justify-center">
        <span className="font-display text-heading font-semibold text-clay uppercase">{first}</span>{" "}
        <span className="text-label font-normal">{rest.join(" ")}</span>
      </Link>
      <nav aria-label="Main" className="hidden lg:block">
        <ul className="flex gap-2">
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-12 items-center px-4 text-label underline-offset-8 transition-colors hover:text-clay hover:underline active:text-clay">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <MobileMenu />
    </header>
  );
}
