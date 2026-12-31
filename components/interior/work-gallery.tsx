"use client";

import { useRef, useState } from "react";
import type { InteriorWork } from "../../lib/interior";
import { photoSrcSet, photoUrl } from "../../lib/photos";
import styles from "./work-gallery.module.css";

export function WorkGallery({ works }: { works: InteriorWork[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<InteriorWork | null>(null);

  function show(work: InteriorWork) {
    setOpen(work);
    dialog.current?.showModal();
  }

  return (
    <>
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {works.map((work, i) => (
          <li key={work.id}>
            <button type="button" onClick={() => show(work)} aria-haspopup="dialog" className="block w-full text-left">
              {work.photos.length > 0 && (
                /* eslint-disable-next-line @next/next/no-img-element -- photos are already resized */
                <img src={photoUrl(work.photos[0], 800)} srcSet={photoSrcSet(work.photos[0])}
                  sizes="(min-width: 64rem) 33vw, (min-width: 48rem) 50vw, 100vw" alt=""
                  loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} decoding="async"
                  className="aspect-[4/3] w-full object-cover" />
              )}
              <span className="block font-semibold">{work.title}</span>
              <span className="block">{work.description}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} aria-labelledby="work-title" className={styles.viewer}
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        onClose={() => setOpen(null)}>
        {open && (
          <div className={styles.content}>
            <div className={styles.bar}>
              <h2 id="work-title">{open.title}</h2>
              <button type="button" className="min-h-12 px-4" onClick={() => dialog.current?.close()}>Close</button>
            </div>
            {open.photos.map((photo, i) => (
              /* eslint-disable-next-line @next/next/no-img-element -- photos are already resized */
              <img key={photo} src={photoUrl(photo, 800)} srcSet={photoSrcSet(photo)} sizes="(min-width: 64rem) 60rem, 100vw"
                alt={open.photos.length > 1 ? `${open.title}, photo ${i + 1}` : open.title}
                loading={i === 0 ? "eager" : "lazy"} className="aspect-[4/3] w-full object-contain" />
            ))}
            <p>{open.categoryName}</p>
            <p>{open.description}</p>
          </div>
        )}
      </dialog>
    </>
  );
}
