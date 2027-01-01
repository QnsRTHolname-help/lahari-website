"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import type { InteriorData, Work } from "../../lib/interior-data";
import { photoUrl } from "../../lib/photos";
import { buildReveals } from "../home/scenes";
import { useSmoothScroll } from "../use-smooth-scroll";
import { Gallery, type GalleryHandle } from "./gallery";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const plain = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** The heading, the sticky room bar and the works. The address is the filter, so Back and reload keep it. */
export function Works({ data, siteName }: { data: InteriorData; siteName: string }) {
  const slug = usePathname().split("/")[2] ?? "";
  const room = data.categories.find((item) => item.slug === slug);
  const works = data.works.filter((work) => !room || work.category === room.slug);
  const tabs = [{ slug: "", name: data.allLabel }, ...data.categories];
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLUListElement>(null);
  const gallery = useRef<GalleryHandle>(null);
  useSmoothScroll();

  useGSAP(() => buildReveals(root.current!), { scope: root, dependencies: [slug], revertOnUpdate: true });

  useEffect(() => {
    document.title = `${room?.name ?? data.title} · ${siteName}`;
    // Keep the chosen room in sight in the bar, without moving the page.
    const list = bar.current!;
    const tab = list.querySelector<HTMLElement>("[aria-current]");
    if (tab) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [room, data.title, siteName]);

  const choose = (event: MouseEvent, next: string) => {
    if (!plain(event)) return;
    event.preventDefault();
    if (next === slug) return;
    window.history.pushState(null, "", next ? `/interior/${next}` : "/interior");
    // From further down, start the new list at its top.
    const top = root.current!.querySelector<HTMLElement>(".works-top")!.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  };

  const view = (event: MouseEvent<HTMLAnchorElement>, work: Work) => {
    if (!plain(event)) return;
    event.preventDefault();
    gallery.current?.open(work, event.currentTarget);
  };

  return (
    <div ref={root}>
      <div className="page pt-8 pb-4">
        <h1 className="display rise">{room?.name ?? data.title}</h1>
        <p className="mt-4 text-cocoa">{data.intro}</p>
      </div>
      <div className="works-top" />
      <nav aria-label="Rooms" className="rooms-bar">
        <ul ref={bar} className="page" data-lenis-prevent-wheel>
          {tabs.map((tab) => (
            <li key={tab.slug}>
              <a
                href={tab.slug ? `/interior/${tab.slug}` : "/interior"}
                className="chip cut press"
                aria-current={tab.slug === slug ? "page" : undefined}
                onClick={(event) => choose(event, tab.slug)}
              >
                {tab.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="page works-area">
        {works.length > 0 ? (
          <ul key={slug} className="works">
            {works.map((work, i) => (
              <li key={work.id} style={{ "--i": Math.min(i, 3) } as CSSProperties}>
                {/* A link to the large photo, so it still opens without JavaScript. */}
                <a href={photoUrl(work.photos[0], 1600)} className="work press" aria-haspopup="dialog" onClick={(event) => view(event, work)}>
                  <span className="work-photo cut" data-mask>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service */}
                    <img
                      src={photoUrl(work.photos[0], 800)}
                      srcSet={`${photoUrl(work.photos[0], 800)} 800w, ${photoUrl(work.photos[0], 1600)} 1600w`}
                      sizes="(min-width: 768px) 560px, 100vw"
                      alt=""
                      loading={i === 0 ? "eager" : "lazy"}
                    />
                  </span>
                  <h2 className="work-name">{work.title}</h2>
                </a>
                <p className="mt-2 max-w-prose">{work.description}</p>
                {work.sample && <p className="text-label text-cocoa">{data.sampleLabel}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <div key={slug} className="works-empty cut">
            <h2 className="heading">{data.empty.title.replace("{room}", room?.name.toLowerCase() ?? "")}</h2>
            <p className="mt-4">{data.empty.text}</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <a href="#planner" className="chip chip-solid cut press">
                {data.empty.plan}
              </a>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- pushState, not a navigation; the href is for no-JavaScript */}
              <a href="/interior" className="chip cut press" onClick={(event) => choose(event, "")}>
                {data.empty.all}
              </a>
            </div>
          </div>
        )}
      </div>
      <Gallery key={slug} ref={gallery} works={works} data={data} />
    </div>
  );
}
