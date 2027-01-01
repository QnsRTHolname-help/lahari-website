import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Category } from "../../lib/content";
import { ButtonLink } from "../button";
import { ChatButton } from "../chat-button";
import { Stagger } from "../stagger";
import { Photo } from "./photo";
import { BARE_RUG, FURNITURE, ROOM, STEP_IMAGES } from "./room-layers";

function Layer({ src, eager = false, ...props }: { src: string; eager?: boolean } & ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element -- static renders in public/
  return <img src={src} alt="" loading={eager ? "eager" : "lazy"} width={1200} height={1200} {...props} />;
}

type Step = { text: string; lead?: string; link: { href: string; label: string } | null };

/**
 * The opening: one room taken apart and put back by the scroll. Without motion it is four stills, one under the other.
 * The layered pictures in .room-view play the scene until the live 3D room takes over, and wherever it can not run.
 */
export function RoomStory({ steps, note, children }: { steps: Step[]; note: string; children?: ReactNode }) {
  return (
    <section className="room" aria-labelledby="headline">
      <div className="stage">
        <ol className="room-steps page">
          {steps.map(({ text, lead, link }, i) => (
            <li key={i} data-step>
              <Stagger onLoad={i === 0} className="room-words">
                {i === 0 ? (
                  <h1 id="headline" className="big">
                    {text}
                  </h1>
                ) : (
                  <p className="big">{text}</p>
                )}
                {lead && <p className="text-lead text-cocoa">{lead}</p>}
                {link && (
                  <div>
                    <ButtonLink href={link.href} variant={i === 0 ? "primary" : "secondary"}>
                      {link.label}
                    </ButtonLink>
                  </div>
                )}
              </Stagger>
              <div className="room-still" data-rise>
                {STEP_IMAGES[i].map((src) => (
                  <Layer key={src} src={src} eager={i === 0} />
                ))}
              </div>
            </li>
          ))}
        </ol>
        <div className="room-view" aria-hidden="true">
          <div className="room-square">
          <div className="room-layers">
            <Layer src={ROOM.bare} data-room="bare" />
            <Layer src={ROOM.shaded} data-room="shaded" eager fetchPriority="high" />
            <div className="room-pieces">
              {FURNITURE.map((src, i) => (
                <div key={src} data-piece>
                  {i === 0 && <Layer src={BARE_RUG} />}
                  <Layer src={src} data-shade={i === 0 ? "" : undefined} eager />
                </div>
              ))}
            </div>
          </div>
          {children}
          </div>
        </div>
        <p className="room-note">{note}</p>
      </div>
    </section>
  );
}

/** A full-screen photo that settles while its sentence lights up word by word. */
export function Statement({ text, photo, alt }: { text: string; photo: string; alt: string }) {
  return (
    <section className="statement on-dark">
      <div className="stage">
        <div className="statement-photo">
          <Photo photo={photo} alt={alt} sizes="100vw" />
        </div>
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
