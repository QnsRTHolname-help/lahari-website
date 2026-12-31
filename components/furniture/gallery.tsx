"use client";

import { useRef, useState } from "react";
import { Photo } from "./photo";

// Swipe on a phone, or tap a small photo. The strip scrolls natively, so it works without script.
export function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);

  function show(index: number) {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.current?.scrollTo({ left: index * strip.current.clientWidth, behavior: still ? "instant" : "smooth" });
  }

  return (
    <section aria-label={`Photos of ${name}`}>
      <div ref={strip} tabIndex={photos.length > 1 ? 0 : undefined} data-testid="gallery"
        onScroll={({ currentTarget: bar }) => setShown(Math.round(bar.scrollLeft / bar.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
        {photos.map((photo, index) => (
          <Photo key={photo} photo={photo} eager={index === 0} sizes="(min-width: 64rem) 36rem, 100vw"
            alt={photos.length > 1 ? `${name}, photo ${index + 1} of ${photos.length}` : name}
            className="aspect-[4/3] w-full shrink-0 snap-center object-cover" />
        ))}
      </div>
      {photos.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-3">
          {photos.map((photo, index) => (
            <li key={photo}>
              <button type="button" onClick={() => show(index)} aria-label={`Show photo ${index + 1}`}
                aria-current={index === shown ? "true" : undefined}
                className="block border-2 border-transparent p-0.5 aria-[current]:border-ink">
                <Photo photo={photo} sizes="5rem" className="h-14 w-20 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
