"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function CategoryBar({ categories }: { categories: { slug: string; name: string }[] }) {
  const list = useRef<HTMLUListElement>(null);
  const current = usePathname().split("/")[2];

  // Brings the chosen category into view inside the bar, without moving the page.
  useEffect(() => {
    const bar = list.current;
    const link = bar?.querySelector<HTMLElement>("[data-current]");
    if (bar && link) bar.scrollLeft = link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2;
  }, [current]);

  return (
    <nav aria-label="Furniture categories" className="min-w-0 flex-1">
      <ul ref={list} className="relative flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {[{ slug: "products", name: "All Products" }, ...categories].map(({ slug, name }) => {
          const chosen = slug === current;
          return (
            <li key={slug} className="shrink-0">
              <Link href={`/furniture/${slug}`} aria-current={chosen ? "true" : undefined}
                data-current={chosen ? "" : undefined}
                className={`flex min-h-12 items-center px-4 ${chosen ? "bg-ink text-cream" : "border border-ink/30"}`}>
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
