import type { CSSProperties } from "react";
import { ButtonLink } from "../button";
import { Container } from "../container";
import { PhotoFrame } from "../photo-frame";
import styles from "./intro.module.css";

// Where each of the four photos starts from before they come together.
const STARTS = [
  ["-60%", "-40%", "-10deg"],
  ["60%", "-40%", "9deg"],
  ["-60%", "40%", "8deg"],
  ["60%", "40%", "-9deg"],
] as const;

type Props = { title: string; text: string; button: string; photos: string[] };

// One photo per category. With fewer categories the photos repeat.
export function Intro({ title, text, button, photos }: Props) {
  return (
    <section className={`${styles.intro} on-dark`} data-testid="intro">
      <div className={styles.pieces} aria-hidden="true">
        {photos.length > 0 && STARTS.map(([x, y, turn], i) => (
          <div key={i} className={styles.piece} style={{ "--i": i, "--x": x, "--y": y, "--turn": turn } as CSSProperties}>
            <PhotoFrame photo={photos[i % photos.length]} alt="" sizes="(min-width: 64rem) 30vw, 50vw"
              priority className="h-full" />
          </div>
        ))}
      </div>
      <Container className={styles.words}>
        <h1 className="max-w-[14ch] text-display lg:text-display-wide">{title}</h1>
        <p className="mt-2 lg:mt-4">{text}</p>
        <ButtonLink href="#categories" variant="light" className="mt-6">{button}</ButtonLink>
      </Container>
    </section>
  );
}
