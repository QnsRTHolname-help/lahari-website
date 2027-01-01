"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import type { InteriorWork } from "../../lib/interior";
import type { PageContent } from "../../lib/page-content";
import { photoSrcSet, photoUrl } from "../../lib/photos";
import { prefersReducedMotion } from "../reduced-motion";
import { Stagger } from "../stagger";
import { useSmoothScroll } from "../use-smooth-scroll";
import { Gallery, type GalleryHandle } from "./gallery";
import { buildReveals } from "./reveals";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const plain = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

type Props = {
  text: PageContent<"interior">;
  rooms: { slug: string; name: string }[];
  works: InteriorWork[];
  siteName: string;
};

/** The heading, the sticky room bar and the works. The address is the filter, so Back and reload keep it. */
export function Works({ text, rooms, works: all, siteName }: Props) {
  const slug = usePathname().split("/")[2] ?? "";
  const room = rooms.find((item) => item.slug === slug);
  const title = room?.name ?? text.interior_page_title;
  const works = all.filter((work) => !room || work.category === room.slug);
  const tabs = [{ slug: "", name: "All" }, ...rooms];
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLUListElement>(null);
  const gallery = useRef<GalleryHandle>(null);
  useSmoothScroll();

  useGSAP(() => void (prefersReducedMotion() || buildReveals(root.current!)), { scope: root, dependencies: [slug], revertOnUpdate: true });

  useEffect(() => {
    document.title = `${title} | ${siteName}`;
    // Keep the chosen room in sight in the bar, without moving the page.
    const list = bar.current!;
    const tab = list.querySelector<HTMLElement>("[aria-current]");
    if (tab) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: prefersReducedMotion() ? "instant" : "smooth" });
  }, [slug, title, siteName]);

  const choose = (event: MouseEvent, next: string) => {
    if (!plain(event)) return;
    event.preventDefault();
    if (next === slug) return;
    window.history.pushState(null, "", next ? `/interior/${next}` : "/interior");
    // From further down, start the new list at its top.
    // The site header comes back on the way up, so leave room for it.
    const siteHeader = document.querySelector<HTMLElement>(".site-header");
    const header = siteHeader ? siteHeader.offsetHeight + 2 * parseFloat(getComputedStyle(siteHeader).marginTop) : 0;
    const top = root.current!.querySelector<HTMLElement>(".works-top")!.getBoundingClientRect().top + window.scrollY - header;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  };

  const view = (event: MouseEvent<HTMLAnchorElement>, work: InteriorWork) => {
    if (!plain(event)) return;
    event.preventDefault();
    gallery.current?.open(work, event.currentTarget);
  };

  return (
    <div ref={root}>
      <div className="page pt-8 pb-4">
        <h1 className="display">{title}</h1>
        <p className="mt-5 max-w-prose text-lead quiet">{text.interior_page_text}</p>
      </div>
      <div className="works-top" />
      <nav aria-label="Rooms" className="rooms-bar">
        <ul ref={bar} data-lenis-prevent-wheel>
          {tabs.map((tab) => (
            <li key={tab.slug}>
              <a
                href={tab.slug ? `/interior/${tab.slug}` : "/interior"}
                className="room-chip press"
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
          <Stagger as="ul" onLoad key={slug} className="works grid-12">
            {works.map((work, i) => (
              <li key={work.id} className="col-span-full md:col-span-2 lg:col-span-6">
                {/* A link to the large photo, so it still opens without JavaScript. */}
                <a href={photoUrl(work.photos[0], 1600)} className="work press" aria-haspopup="dialog" onClick={(event) => view(event, work)}>
                  <span className="work-photo cut">
                    {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service */}
                    <img
                      data-mask
                      src={photoUrl(work.photos[0], 800)}
                      srcSet={photoSrcSet(work.photos[0])}
                      sizes="(min-width: 768px) 560px, 100vw"
                      alt=""
                      loading={i === 0 ? "eager" : "lazy"}
                      fetchPriority={i === 0 ? "high" : undefined}
                    />
                  </span>
                  <h2 className="work-name px-2">{work.title}</h2>
                </a>
                <p className="mt-2 max-w-prose px-2">{work.description}</p>
                {work.sample && <p className="quiet px-2">Sample photo</p>}
              </li>
            ))}
          </Stagger>
        ) : (
          <div key={slug} className="works-empty cut">
            <h2 className="heading">{text.interior_empty_title.replace("{room}", room?.name.toLowerCase() ?? "")}</h2>
            <p className="mt-4">{text.interior_empty_text}</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <a href="#planner" className="room-chip room-chip-solid press">
                Plan my space
              </a>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- pushState, not a navigation; the href is for no-JavaScript */}
              <a href="/interior" className="room-chip press" onClick={(event) => choose(event, "")}>
                See all work
              </a>
            </div>
          </div>
        )}
      </div>
      <Gallery key={slug} ref={gallery} works={works} />
    </div>
  );
}
