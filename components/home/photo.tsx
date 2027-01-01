import { photoSrcSet, photoUrl } from "../../lib/photos";

/** Full-bleed or card photo. Its shape and corners come from the box around it. Only the hero is eager. */
export function Photo({ photo, alt = "", sizes, eager = false }: { photo: string; alt?: string; sizes: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service
    <img src={photoUrl(photo, 800)} srcSet={photoSrcSet(photo)} sizes={sizes} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
  );
}
