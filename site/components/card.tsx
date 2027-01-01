import Link from "next/link";
import type { ReactNode } from "react";
import { PhotoFrame } from "./photo-frame";

type Props = {
  title: string;
  photo: string;
  sizes: string;
  href?: string;
  /** The photo is on the first screen. */
  priority?: boolean;
  /** A glass label over the photo, for example a price. */
  badge?: string;
  /** Anything under the title: a description, or an Add button. */
  children?: ReactNode;
};

export function Card({ title, photo, sizes, href, priority, badge, children }: Props) {
  return (
    <article className="card">
      <div className="card-photo relative cut [--cut:1.375rem]">
        <PhotoFrame photo={photo} alt="" sizes={sizes} priority={priority} />
        {badge && <p className="badge">{badge}</p>}
      </div>
      <h2 className="mt-4 px-2 text-title font-semibold">
        {href ? (
          <Link href={href} className="card-link">
            {title}
          </Link>
        ) : (
          title
        )}
      </h2>
      {children && <div className="px-2">{children}</div>}
    </article>
  );
}
