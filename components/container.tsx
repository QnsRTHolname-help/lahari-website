import type { ReactNode } from "react";

/** The page's side gutters and widest line. */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`page ${className}`}>{children}</div>;
}
