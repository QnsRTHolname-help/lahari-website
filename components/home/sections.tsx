import Link from "next/link";
import type { ComponentProps } from "react";
import type { Category } from "../../lib/content";
import { Photo } from "./photo";
import { BARE_RUG, FURNITURE, ROOM, ROOM_STEPS } from "./room-story";

export function Hero({ title, photo, alt }: { title: string; photo: string; alt: string }) {
  return (
    <section className="hero" aria-labelledby="headline">
      <div className="stage">
        <div className="hero-photo">
          <Photo photo={photo} alt={alt} sizes="100vw" eager />
        </div>
        <div className="hero-words">
          <h1 id="headline" className="display rise">
            {title}
          </h1>
        </div>
      </div>
    </section>
  );
}

export function Statement({ text }: { text: string }) {
  return (
    <section className="statement">
      <div className="stage">
        <p className="page big">
          {text.split(" ").map((word, i) => (
            <span key={i} data-word>
              {word}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

function Layer({ src, ...props }: { src: string } & ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element -- static renders in public/
  return <img src={src} alt="" loading="lazy" width={1200} height={1200} {...props} />;
}

/** One room taken apart and put back. Without motion, four stills; with it, one stage that the scroll drives. */
export function RoomStory({ title, note }: { title: string; note: string }) {
  return (
    <section className="room" aria-labelledby="room-title">
      <div className="stage">
        <h2 id="room-title" className="sr-only">
          {title}
        </h2>
        <ol className="room-steps page">
          {ROOM_STEPS.map(({ text, images }) => (
            <li key={text}>
              <p className="big" data-step>
                {text}
              </p>
              <div className="room-still" data-rise>
                {images.map((src) => (
                  <Layer key={src} src={src} />
                ))}
              </div>
            </li>
          ))}
        </ol>
        <div className="room-view" aria-hidden="true">
          <Layer src={ROOM.bare} data-room="bare" />
          <Layer src={ROOM.shaded} data-room="shaded" />
          <div className="room-pieces">
            {FURNITURE.map((src, i) => (
              <div key={src} data-piece>
                {i === 0 && <Layer src={BARE_RUG} />}
                <Layer src={src} data-shade={i === 0 ? "" : undefined} />
              </div>
            ))}
          </div>
        </div>
        <p className="room-note">{note}</p>
      </div>
    </section>
  );
}

export function Interiors({ title, more, rooms }: { title: string; more: string; rooms: Category[] }) {
  return (
    <section className="stack" aria-labelledby="interiors">
      <div className="page">
        <h2 id="interiors" className="big" data-rise>
          {title}
        </h2>
        <ul>
          {rooms.map((room) => (
            <li key={room.slug} data-stacked>
              <Link href={`/interior/${room.slug}`} className="stack-card cut press">
                <span className="mask">
                  <Photo photo={room.photo} sizes="(min-width: 1024px) 1136px, 100vw" />
                </span>
                <span className="card-name">{room.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/interior" className="text-link press">
          {more}
        </Link>
      </div>
    </section>
  );
}

export function FurnitureGallery({ title, categories }: { title: string; categories: Category[] }) {
  return (
    <section className="gallery" aria-labelledby="furniture">
      <div className="stage">
        <h2 id="furniture" className="page big" data-rise>
          {title}
        </h2>
        <ul className="gallery-track">
          {categories.map((category) => (
            <li key={category.slug}>
              <a href={`/furniture/${category.slug}`} className="gallery-card cut press" data-expand>
                <span className="mask">
                  <Photo photo={category.photo} sizes="(min-width: 1024px) 560px, 80vw" />
                </span>
                <span className="card-name">{category.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Closing({ title, button, href }: { title: string; button: string; href: string }) {
  return (
    <section className="closing" aria-labelledby="closing">
      <div className="closing-shape" aria-hidden="true" />
      <h2 id="closing" className="display" data-rise>
        {title}
      </h2>
      <a href={href} className="whatsapp cut press" data-rise rel="noopener">
        {button}
      </a>
    </section>
  );
}
