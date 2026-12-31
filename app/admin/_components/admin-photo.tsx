"use client";

import { client } from "../_lib/client";

export function AdminPhoto({ photo, alt, className = "" }: { photo: string; alt: string; className?: string }) {
  // Photos come from our own storage, already resized.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={client.photoSrc(photo, 800)} alt={alt} loading="lazy" className={`bg-ink/10 object-cover ${className}`} />;
}
