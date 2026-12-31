import { photoSrcSet, photoUrl } from "../../lib/photos";

type Props = { photo: string; alt?: string; sizes: string; className?: string; eager?: boolean };

export function Photo({ photo, alt = "", sizes, className, eager = false }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- photos are already resized
    <img src={photoUrl(photo, 800)} srcSet={photoSrcSet(photo)} sizes={sizes} alt={alt} className={className}
      loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
  );
}
