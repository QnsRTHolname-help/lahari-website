import type { CSSProperties } from "react";
import { jointPath, type Joint } from "../lib/joint";
import { photoSrcSet, photoUrl } from "../lib/photos";

type Props = Joint & {
  /** A different joint from 64rem up, for photos that stack on a phone and sit side by side on a desktop. */
  desktop?: Joint;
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

/** A photo cut to the site's joint. Neighbours lock when they overlap by `--joint-overlap`. */
export function PhotoFrame({ photo, alt, sizes, className = "aspect-[4/3]", priority = false, tail, socket, desktop }: Props) {
  const clip = jointPath({ tail, socket });
  const style = { "--clip": clip, "--clip-desktop": desktop ? jointPath(desktop) : clip } as CSSProperties;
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
      style={style}
      className={`photo-frame block w-full bg-cream-deep object-cover ${className}`}
    />
  );
}
