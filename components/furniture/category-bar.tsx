"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { chipClass } from "../button";

type Props = { allProducts: string; categories: { slug: string; name: string }[] };

export function CategoryBar({ allProducts, categories }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const current = usePathname().split("/")[2];

  // Brings the chosen category into view inside the bar, without moving the page.
  useEffect(() => {
    const bar = list.current;
    const link = bar?.querySelector<HTMLElement>("[data-current]");
    if (bar && link) bar.scrollLeft = link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2;
  }, [current]);

  return (
    <nav aria-label="Furniture categories">
      <ul ref={list} className="relative -mx-6 flex gap-2 overflow-x-auto px-6 py-1 lg:-mx-8 lg:px-8 [scrollbar-width:none]">
        {[{ slug: "products", name: allProducts }, ...categories].map(({ slug, name }) => {
          const chosen = slug === current;
          return (
            <li key={slug} className="shrink-0">
              <Link href={`/furniture/${slug}`} aria-current={chosen ? "true" : undefined}
                data-current={chosen ? "" : undefined} className={chipClass()}>
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
