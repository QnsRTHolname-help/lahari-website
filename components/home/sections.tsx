import Link from "next/link";
import type { Category } from "../../lib/content";
import { ButtonLink } from "../button";
import { ChatButton } from "../chat-button";
import { Stagger } from "../stagger";
import { Photo } from "./photo";
import { ROOM_LAYERS } from "./room-layers";

export function Hero({ title, text, link, photo, alt }: { title: string; text: string; link: { href: string; label: string }; photo: string; alt: string }) {
  return (
    <section className="hero on-dark" aria-labelledby="headline">
      <div className="stage">
        <div className="hero-photo">
          <Photo photo={photo} alt={alt} sizes="100vw" eager />
        </div>
        <div className="hero-words">
          <Stagger onLoad className="hero-lines page">
            <h1 id="headline" className="big">
              {title}
            </h1>
            <p className="text-lead">{text}</p>
            <div>
              <ButtonLink href={link.href}>{link.label}</ButtonLink>
            </div>
          </Stagger>
        </div>
      </div>
    </section>
  );
}

/** One sentence on its own screen, lighting up word by word. */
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

/** An empty room built up layer by layer. Without motion: the finished room and every caption. */
export function Transformation({ title, note, captions }: { title: string; note: string; captions: string[] }) {
  return (
    <section className="room" aria-labelledby="room-title">
      <div className="stage">
        <h2 id="room-title">{title}</h2>
        <div className="room-view">
          <div className="room-frame glass cut">
            <div className="room-layers" role="img" aria-label={`${title}. ${note}`}>
              {ROOM_LAYERS.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element -- static renders in public/
                <img key={src} data-layer src={src} alt="" loading="lazy" width={1080} height={1350} />
              ))}
            </div>
          </div>
        </div>
        <p className="room-note">{note}</p>
        <ol className="room-captions">
          {captions.map((caption, i) => (
            <li key={i} data-caption>
              {caption}
            </li>
          ))}
        </ol>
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
              <Link href={`/interior/${room.slug}`} className="stack-card cut">
                <span className="mask">
                  <Photo photo={room.photo} sizes="(min-width: 64rem) 71rem, 100vw" />
                </span>
                <span className="card-name">{room.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/interior" variant="secondary">
          {more}
        </ButtonLink>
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
        <Stagger as="ul" className="gallery-track">
          {categories.map((category) => (
            <li key={category.slug}>
              <a href={`/furniture/${category.slug}`} className="gallery-card cut" data-expand>
                <span className="mask">
                  <Photo photo={category.photo} sizes="(min-width: 64rem) 30rem, 80vw" />
                </span>
                <span className="card-name">{category.name}</span>
              </a>
            </li>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

export function Closing({ title, button, href }: { title: string; button: string; href: string }) {
  return (
    <section className="closing" aria-labelledby="closing">
      <div className="closing-shape" aria-hidden="true" />
      <Stagger className="closing-words">
        <h2 id="closing" className="big">
          {title}
        </h2>
        <div>
          <ChatButton href={href} label={button} className="btn-large" />
        </div>
      </Stagger>
    </section>
  );
}
