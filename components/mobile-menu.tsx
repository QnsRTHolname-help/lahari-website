"use client";

import Link from "next/link";
import { useRef } from "react";
import { Button } from "./button";
import { NAV_LINKS } from "./nav-links";

// A modal <dialog> gives the focus trap, Escape and focus return without extra code.
export function MobileMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      {/* Only the button hides on wide screens, so a sheet left open on rotation stays closable. */}
      <Button className="lg:hidden" variant="secondary" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Menu
      </Button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        className="menu-sheet m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-y-auto bg-cream px-6 py-4 text-ink open:flex"
      >
        <Button variant="secondary" className="self-end" onClick={close}>
          Close
        </Button>
        <nav aria-label="Main" className="mt-6">
          <ul>
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href} className="border-b border-sand">
                <Link href={href} onClick={close} className="block py-4 font-display text-heading font-semibold transition-colors hover:text-clay active:text-clay">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
