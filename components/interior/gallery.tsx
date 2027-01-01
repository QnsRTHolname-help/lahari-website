"use client";

import { useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";
import type { InteriorWork } from "../../lib/interior";
import { photoSrcSet, photoUrl } from "../../lib/photos";
import { prefersReducedMotion } from "../reduced-motion";

export type GalleryHandle = { open: (work: InteriorWork, photo: HTMLElement, opener: HTMLElement) => void };

/** Full screen. Swiping is the browser's own scroll snapping, across every photo of the works on show. */
export function Gallery({ works, ref }: { works: InteriorWork[]; ref: Ref<GalleryHandle> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const from = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const slides = works.flatMap((work) => work.photos.map((photo, n) => ({ work, photo, n })));

  useImperativeHandle(ref, () => ({
    open(work, photo, opener) {
      const view = dialog.current!;
      const start = slides.findIndex((slide) => slide.work.id === work.id);
      from.current = opener;
      view.showModal();
      track.current!.scrollTo({ left: start * track.current!.clientWidth, behavior: "instant" });
      setIndex(start);
      // The stylesheet already fades it in.
      if (prefersReducedMotion()) return;
      // Grows out of the tapped photo, as the home page cards do.
      const box = photo.getBoundingClientRect();
      const inset = `inset(${box.top}px ${window.innerWidth - box.right}px ${window.innerHeight - box.bottom}px ${box.left}px)`;
      view.animate([{ clipPath: inset }, { clipPath: "inset(0px 0px 0px 0px)" }], { duration: 450, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    },
  }));

  const go = (to: number) => {
    const list = track.current!;
    list.scrollTo({ left: Math.min(slides.length - 1, Math.max(0, to)) * list.clientWidth, behavior: prefersReducedMotion() ? "instant" : "smooth" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    go(index + (event.key === "ArrowRight" ? 1 : -1));
  };

  return (
    <dialog
      ref={dialog}
      className="gallery-view"
      aria-label={slides[index]?.work.title}
      data-lenis-prevent
      onKeyDown={onKeyDown}
      onClose={() => from.current?.focus({ preventScroll: true })}
    >
      <div className="gallery-top">
        <p aria-live="polite">{slides.length > 1 ? `${index + 1} / ${slides.length}` : ""}</p>
        <button type="button" className="btn btn-secondary" autoFocus onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      <ul
        ref={track}
        className="gallery-slides"
        onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
      >
        {slides.map(({ work, photo, n }, i) => (
          <li key={`${work.id}-${photo}`} inert={i !== index}>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service */}
              <img
                src={photoUrl(photo, 800)}
                srcSet={photoSrcSet(photo)}
                sizes="100vw"
                alt={work.photos.length > 1 ? `${work.title}, ${n + 1}` : work.title}
                loading="lazy"
              />
              <figcaption>
                <p className="gallery-name">{work.title}</p>
                <p>{work.description}</p>
                {work.sample && <p className="gallery-note">Sample photo</p>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {slides.length > 1 && (
        <div className="gallery-steps">
          <button type="button" className="btn btn-secondary" aria-disabled={index === 0} onClick={() => go(index - 1)}>
            Previous
          </button>
          <button type="button" className="btn btn-secondary" aria-disabled={index === slides.length - 1} onClick={() => go(index + 1)}>
            Next
          </button>
        </div>
      )}
    </dialog>
  );
}
