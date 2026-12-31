import type { CSSProperties } from "react";
import { photoSrcSet, photoUrl } from "../../lib/photos";
import styles from "./room-story.module.css";

// Six polygons that tile the frame exactly, in percent, and where each one starts from.
const PIECES = [
  { shape: [[0, 0], [42, 0], [30, 48], [0, 56]], from: ["-22%", "-16%", "-14deg"] },
  { shape: [[42, 0], [100, 0], [100, 38], [64, 52], [30, 48]], from: ["18%", "-20%", "11deg"] },
  { shape: [[0, 56], [30, 48], [38, 100], [0, 100]], from: ["-24%", "14%", "10deg"] },
  { shape: [[30, 48], [64, 52], [58, 100], [38, 100]], from: ["-4%", "26%", "-9deg"] },
  { shape: [[64, 52], [100, 38], [100, 74], [61, 76]], from: ["26%", "4%", "13deg"] },
  { shape: [[61, 76], [100, 74], [100, 100], [58, 100]], from: ["20%", "24%", "-12deg"] },
] as const;

type Props = { room: string; interior: string[]; furniture: string[] };

// Interior and furniture photos, cut into polygons, join into the finished room on scroll.
// Pure CSS: without scroll animation, or with reduced motion, only the finished room shows.
export function RoomStory({ room, interior, furniture }: Props) {
  const photos = PIECES.map((_, i) => {
    const source = i % 2 === 0 ? interior : furniture;
    return source[Math.floor(i / 2) % source.length] ?? room;
  });
  return (
    <div className={styles.frame} data-testid="room-story">
      {/* eslint-disable-next-line @next/next/no-img-element -- photos are already resized, see docs/plan.md */}
      <img className={styles.room} src={photoUrl(room, 800)} srcSet={photoSrcSet(room)}
        sizes="(min-width: 64rem) 60rem, 100vw" alt="" loading="lazy" decoding="async" />
      <div className={styles.pieces} aria-hidden="true">
        {PIECES.map(({ shape, from: [x, y, turn] }, i) => (
          <div
            key={i}
            className={styles.piece}
            style={{
              clipPath: `polygon(${shape.map(([px, py]) => `${px}% ${py}%`).join(", ")})`,
              "--x": x, "--y": y, "--turn": turn,
            } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(photos[i], 800)} alt="" loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
    </div>
  );
}
