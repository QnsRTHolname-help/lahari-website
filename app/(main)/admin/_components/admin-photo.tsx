"use client";

import { photoUrl } from "../../../../site/lib/photos";

export function AdminPhoto({ photo, alt, className = "" }: { photo: string; alt: string; className?: string }) {
  // Photos come from our own storage, already resized.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photoUrl(photo, 800)} alt={alt} loading="lazy" className={`bg-linen object-cover ${className}`} />;
}
