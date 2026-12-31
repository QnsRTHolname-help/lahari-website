"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "../lib/nav";

export function NavLinks({ className, onNavigate }: { className: string; onNavigate?: () => void }) {
  const path = usePathname();
  return NAV.map(({ href, label }) => (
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
