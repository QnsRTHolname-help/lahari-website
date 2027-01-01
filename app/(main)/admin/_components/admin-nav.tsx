"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "./ui";

const SCREENS = [
  ["/admin", "Dashboard"],
  ["/admin/pages", "Page words and photos"],
  ["/admin/products", "Products"],
  ["/admin/categories", "Categories"],
  ["/admin/works", "Interior works"],
  ["/admin/services", "Services"],
  ["/admin/contact", "Contact details"],
] as const;

export function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="glass-float sticky top-1.5 z-10 m-1.5 max-h-[calc(100dvh-0.75rem)] overflow-y-auto rounded-[2rem] lg:top-3 lg:m-3 lg:h-[calc(100dvh-1.5rem)] lg:max-h-none lg:w-64 lg:shrink-0">
      <div className="flex items-center justify-between py-2 pr-2 pl-5 lg:py-6">
        <p className="font-display text-[1.75rem] leading-9 font-semibold">Lahari admin</p>
        <Button className="lg:hidden" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </Button>
      </div>
      <nav id="admin-menu" aria-label="Admin" className={`px-2 pb-3 lg:block ${open ? "" : "hidden"}`}>
        <ul>
          {SCREENS.map(([href, label]) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                aria-current={pathname === href ? "page" : undefined}
                className="flex min-h-12 items-center rounded-full px-4 hover:bg-white/60 aria-[current=page]:bg-clay aria-[current=page]:text-cream"
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            {/* A full page load, so the website shows the latest changes. */}
            <a href="/" target="_blank" className="flex min-h-12 items-center rounded-full px-4 underline underline-offset-4 hover:bg-white/60">
              View website
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
