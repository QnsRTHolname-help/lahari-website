import Link from "next/link";
import { photoUrl } from "../lib/photos";
import type { Site } from "../lib/site";

/** The client's logo once they add one. Until then the name in type, its first word leading. */
export function Wordmark({ site: { name, logo }, className = "" }: { site: Site; className?: string }) {
  if (logo) {
    return (
      <Link href="/" className={`flex min-h-12 min-w-12 shrink-0 items-center ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- photos are already resized in R2 */}
        <img src={photoUrl(logo, 800)} alt={name} className="h-12 w-auto max-w-40 object-contain object-left lg:h-14 lg:max-w-56" />
      </Link>
    );
  }

  const [first, ...rest] = name.split(" ");
  return (
    <Link href="/" className="flex min-h-12 flex-col justify-center leading-none">
      <span className="font-display text-heading font-semibold text-clay uppercase">{first}</span>{" "}
      <span className="text-base leading-none">{rest.join(" ")}</span>
    </Link>
  );
}
