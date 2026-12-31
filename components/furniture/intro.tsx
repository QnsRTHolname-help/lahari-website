import type { CSSProperties } from "react";
import { ButtonLink } from "../button";
import { Container } from "../container";
import { PhotoFrame } from "../photo-frame";
import styles from "./intro.module.css";

// Four polygons that tile the photo area exactly, in percent, and where each one starts from.
const PIECES = [
  { shape: [[0, 0], [56, 0], [44, 46], [0, 54]], from: ["-60%", "-40%", "-10deg"] },
  { shape: [[56, 0], [100, 0], [100, 42], [44, 46]], from: ["60%", "-40%", "9deg"] },
  { shape: [[0, 54], [44, 46], [52, 100], [0, 100]], from: ["-60%", "40%", "8deg"] },
  { shape: [[44, 46], [100, 42], [100, 100], [52, 100]], from: ["60%", "40%", "-9deg"] },
] as const;

// Fits the photo to the piece's own box, so each piece shows its furniture and not one corner of it.
function place(shape: readonly (readonly [number, number])[]): CSSProperties {
  const xs = shape.map(([x]) => x);
  const ys = shape.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const points = shape.map(([x, y]) => `${((x - left) / width) * 100}% ${((y - top) / height) * 100}%`);
  return {
    left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`,
    clipPath: `polygon(${points.join(", ")})`,
  };
}

type Props = { title: string; text: string; button: string; photos: string[] };

// One photo per category. With fewer categories the photos repeat.
export function Intro({ title, text, button, photos }: Props) {
  return (
    <section className={styles.intro} data-testid="intro">
      <div className={styles.pieces} aria-hidden="true">
        {photos.length > 0 && PIECES.map(({ shape, from: [x, y, turn] }, i) => (
          <div key={i} className={styles.piece}
            style={{ ...place(shape), "--i": i, "--x": x, "--y": y, "--turn": turn } as CSSProperties}>
            <PhotoFrame photo={photos[i % photos.length]} alt="" sizes="(min-width: 64rem) 34vw, 56vw"
              priority className="h-full" />
          </div>
        ))}
      </div>
      <Container className={styles.words}>
        <h1 className="max-w-[14ch] font-display text-[2.75rem] leading-none text-balance lg:text-7xl">{title}</h1>
        <p className="mt-4">{text}</p>
        <ButtonLink href="#categories" className="mt-6">{button}</ButtonLink>
      </Container>
    </section>
  );
}
