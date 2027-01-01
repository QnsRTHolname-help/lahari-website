"use client";

import { useRef, useState } from "react";
import { PhotoFrame } from "../photo-frame";
import { prefersReducedMotion } from "../reduced-motion";

// Swipe on a phone, or tap a small photo. The strip scrolls natively, so it works without script.
export function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);

  function show(index: number) {
    strip.current?.scrollTo({ left: index * strip.current.clientWidth, behavior: prefersReducedMotion() ? "instant" : "smooth" });
  }

  return (
    <section aria-label={`Photos of ${name}`}>
      <div ref={strip} tabIndex={photos.length > 1 ? 0 : undefined} data-testid="gallery"
        onScroll={({ currentTarget: bar }) => setShown(Math.round(bar.scrollLeft / bar.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
        {photos.map((photo, index) => (
          <PhotoFrame key={photo} photo={photo} priority={index === 0} sizes="(min-width: 64rem) 55vw, 100vw"
            alt={photos.length > 1 ? `${name}, photo ${index + 1} of ${photos.length}` : name}
            className="aspect-[4/3] shrink-0 snap-center" />
        ))}
      </div>
      {photos.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-3">
          {photos.map((photo, index) => (
            <li key={photo}>
              <button type="button" onClick={() => show(index)} aria-label={`Show photo ${index + 1}`}
                aria-current={index === shown ? "true" : undefined}
                className="block rounded-[1.625rem] border-2 border-transparent p-0.5 aria-[current]:border-clay">
                <PhotoFrame photo={photo} alt="" sizes="5rem" className="h-14 max-w-20 min-w-20" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
