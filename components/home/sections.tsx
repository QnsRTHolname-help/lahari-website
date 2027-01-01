import Link from "next/link";
import type { Category, Service } from "../../lib/content";
import { photoUrl } from "../../lib/photos";
import { Stagger } from "../../site/components/stagger";
import { ROOM_LAYERS } from "./room-layers";

/** Card photo, resized on upload. */
function Photo({ photo, sizes }: { photo: string; sizes: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service
    <img
      src={photoUrl(photo, 800)}
      srcSet={`${photoUrl(photo, 800)} 800w, ${photoUrl(photo, 1600)} 1600w`}
      sizes={sizes}
      alt=""
      loading="lazy"
    />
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

export function Transformation({ title, note, captions }: { title: string; note: string; captions: string[] }) {
  return (
    <section className="room" aria-labelledby="room-title">
      <div className="stage">
        <h2 id="room-title" className="page heading">
          {title}
        </h2>
        <div className="room-view cut" role="img" aria-label={`${title}. ${note} of one living room.`}>
          {ROOM_LAYERS.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- static renders in public/
            <img key={src} data-layer src={src} alt="" loading="lazy" width={1080} height={1350} />
          ))}
        </div>
        <p className="room-note">{note}</p>
        <ol className="room-captions page">
          {captions.map((caption) => (
            <li key={caption} data-caption>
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
              <Link href={`/interior/${room.slug}`} className="stack-card cut press">
                <span className="mask" data-mask>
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
                <span className="mask" data-mask>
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

export function Services({ title, services }: { title: string; services: Service[] }) {
  return (
    <section className="services page" aria-labelledby="services">
      <h2 id="services" className="big" data-rise>
        {title}
      </h2>
      <Stagger as="ul" className="grid-12">
        {services.map((service) => (
          <li key={service.id} className="col-span-4">
            <span className="services-photo cut">
              <Photo photo={service.photo} sizes="(min-width: 48rem) 360px, 100vw" />
            </span>
            <h3>{service.name}</h3>
            <p>{service.description}</p>
          </li>
        ))}
      </Stagger>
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
