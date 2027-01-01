"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { NavItem } from "../lib/site";
import { buttonClass } from "./button";
import { NavLinks } from "./nav-links";

/** A native dialog: it traps focus, closes on Escape and returns focus to the Menu button. */
export function MobileMenu({ items, children }: { items: NavItem[]; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  // The desktop header takes over at this width, so an open menu must not stay behind.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => desktop.matches && dialog.current?.close();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="lg:hidden">
      <button type="button" className={buttonClass("secondary", "max-sm:px-4")} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Menu
      </button>
      <dialog ref={dialog} className="menu" aria-label="Menu" onClick={(event) => event.target === dialog.current && close()}>
        <div className="px-6 pb-6">
          <div className="-mr-4 flex h-15 items-center justify-end">
            <button type="button" className={buttonClass("secondary")} onClick={close}>
              Close
            </button>
          </div>
          <nav aria-label="Main">
            <ul>
              <NavLinks items={items} className="menu-link" onNavigate={close} />
            </ul>
          </nav>
          <div className="pt-6" onClick={close}>
            {children}
          </div>
        </div>
      </dialog>
    </div>
  );
}
