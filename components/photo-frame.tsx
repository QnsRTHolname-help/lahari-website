import { photoSrcSet, photoUrl } from "../lib/photos";

type Props = {
  photo: string;
  /** Describe the photo, or "" when the words beside it already do. */
  alt: string;
  /** How wide the photo is shown, for example "(min-width: 64rem) 33vw, 100vw". */
  sizes: string;
  /** Sets the shape, for example "aspect-[4/3]". */
  className?: string;
  /** The largest photo on the first screen only. */
  priority?: boolean;
};

/** A photo with the site's two cut corners. The cut shrinks on small photos. */
export function PhotoFrame({ photo, alt, sizes, className = "aspect-[4/3]", priority = false }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- photos are already resized in R2
    <img
      src={photoUrl(photo, 800)}
      srcSet={photoSrcSet(photo)}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={`cut block w-full bg-linen object-cover [--cut:min(2rem,14%)] ${className}`}
    />
  );
}
