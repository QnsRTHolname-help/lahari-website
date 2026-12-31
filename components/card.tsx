import Link from "next/link";
import type { ReactNode } from "react";
import { PhotoFrame } from "./photo-frame";

type Props = {
  title: string;
  photo: string;
  sizes: string;
  href?: string;
  /** Sits in the photo's edge like a key in a joint, for example a price. */
  badge?: string;
  /** Anything under the title: a description, or an Add button. */
  children?: ReactNode;
};

export function Card({ title, photo, sizes, href, badge, children }: Props) {
  return (
    <article className="card">
      <div className="relative">
        <PhotoFrame photo={photo} alt="" sizes={sizes} />
        {badge && <p className="badge">{badge}</p>}
      </div>
      <h3 className="mt-4 text-xl font-semibold leading-tight">
        {href ? (
          <Link href={href} className="card-link">
            {title}
          </Link>
        ) : (
          title
        )}
      </h3>
      {children}
    </article>
  );
}
