import Link from "next/link";

/** The header's cart. The furniture step adds the count badge here. */
export function CartLink() {
  return (
    <Link href="/cart" aria-label="Cart" className="flex size-13 items-center justify-center">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M2 4h3l2.6 11h10.6L21 7.5H6" />
        <circle cx="9" cy="19.5" r="1.25" />
        <circle cx="17" cy="19.5" r="1.25" />
      </svg>
    </Link>
  );
}
