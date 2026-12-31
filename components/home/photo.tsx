import { photoUrl } from "../../lib/photos";

/** Full-bleed or card photo, resized on upload. */
export function Photo({ photo, alt = "", sizes, eager = false }: { photo: string; alt?: string; sizes: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service
    <img
      src={photoUrl(photo, 800)}
      srcSet={`${photoUrl(photo, 800)} 800w, ${photoUrl(photo, 1600)} 1600w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
    />
  );
}
