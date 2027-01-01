"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "../lib/site";

export function NavLinks({ items, className, onNavigate }: { items: NavItem[]; className: string; onNavigate?: () => void }) {
  const path = usePathname();
  return items.map(({ href, label }) => (
    <li key={href}>
      <Link
        href={href}
        className={className}
        aria-current={path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined}
        onClick={onNavigate}
      >
        {label}
      </Link>
    </li>
  ));
}
