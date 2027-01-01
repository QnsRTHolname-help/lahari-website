import { photoSrcSet, photoUrl } from "../../lib/photos";

/** Full-bleed or card photo. Its shape and corners come from the box around it. */
export function Photo({ photo, alt = "", sizes }: { photo: string; alt?: string; sizes: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service
    <img src={photoUrl(photo, 800)} srcSet={photoSrcSet(photo)} sizes={sizes} alt={alt} loading="lazy" decoding="async" />
  );
}
