import type { CSSProperties } from "react";
import { Photo } from "./photo";
import styles from "./intro.module.css";

// Four polygons that tile the screen exactly, in percent, and where each one starts from.
const PIECES = [
  { shape: "0 0, 56% 0, 44% 46%, 0 54%", from: ["-30%", "-20%", "-10deg"] },
  { shape: "56% 0, 100% 0, 100% 42%, 44% 46%", from: ["30%", "-20%", "9deg"] },
  { shape: "0 54%, 44% 46%, 52% 100%, 0 100%", from: ["-30%", "20%", "8deg"] },
  { shape: "44% 46%, 100% 42%, 100% 100%, 52% 100%", from: ["30%", "20%", "-9deg"] },
] as const;

// One photo per category. With fewer categories the photos repeat.
export function Intro({ title, text, photos }: { title: string; text: string; photos: string[] }) {
  return (
    <section className={styles.intro}>
      <div className={styles.pieces} aria-hidden="true">
        {photos.length > 0 && PIECES.map(({ shape, from: [x, y, turn] }, i) => (
          <div key={shape} className={styles.piece}
            style={{ clipPath: `polygon(${shape})`, "--i": i, "--x": x, "--y": y, "--turn": turn } as CSSProperties}>
            <Photo photo={photos[i % photos.length]} sizes="100vw" eager />
          </div>
        ))}
      </div>
      <div className={styles.shade} />
      <div className={`${styles.words} px-5 pb-12 text-cream`}>
        <h1 className="max-w-[14ch] text-5xl font-semibold leading-tight">{title}</h1>
        <p className="mt-3 text-xl">{text}</p>
        <a href="#categories" className="mt-6 inline-flex min-h-12 items-center gap-2 bg-cream px-6 font-semibold text-ink">
          See categories <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}
