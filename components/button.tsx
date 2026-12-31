import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "whatsapp" | "light";

/** For a real <button>: `<button className={buttonClass("primary")}>`. */
export function buttonClass(variant: ButtonVariant = "primary", className = ""): string {
  return `btn btn-${variant} ${className}`.trim();
}

type LinkProps = Omit<ComponentProps<typeof Link>, "href"> & { href: string; variant?: ButtonVariant };

export function ButtonLink({ variant = "primary", className, href, children, ...rest }: LinkProps) {
  const classes = buttonClass(variant, className);
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener" className={classes} {...rest}>
      {children}
    </a>
  ) : (
    <Link href={href} className={classes} {...rest}>
      {children}
    </Link>
  );
}

/** For filters and choices. Mark the chosen one with aria-current (links) or aria-pressed (buttons). */
export function chipClass(className = ""): string {
  return `chip ${className}`.trim();
}
