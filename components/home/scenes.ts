import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const all = (root: Element, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];

/**
 * A timeline that follows the scroll past a sticky stage. It trails by a moment, so a thumb's flicks and a
 * wheel's steps come out as one movement.
 */
function scrub(section: Element, start = "top top", end = "bottom bottom") {
  return gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: section, start, end, scrub: 0.5, invalidateOnRefresh: true },
  });
}

/** How far the gallery has to travel. From layout positions: scrollWidth shrinks as the cards are moved. */
function sideways(track: HTMLElement): number {
  const first = track.firstElementChild as HTMLElement;
  const last = track.lastElementChild as HTMLElement;
  const gutter = parseFloat(getComputedStyle(track).paddingLeft);
  return Math.max(0, last.offsetLeft + last.offsetWidth - first.offsetLeft + 2 * gutter - track.clientWidth);
}

/** The pinned story. CSS sticky does the pinning, once [data-motion] makes the sections tall. */
export function buildScenes(root: HTMLElement) {
  const [hero, statement, room, stack, gallery, closing] = ["hero", "statement", "room", "stack", "gallery", "closing"].map(
    (name) => root.querySelector<HTMLElement>(`.${name}`),
  );

  if (hero) {
    // Ends when the statement has covered it, so the photo never stops while it is in sight.
    scrub(hero, "top top", "bottom top")
      .fromTo(all(hero, ".hero-photo"), { scale: 1.3 }, { scale: 1, duration: 1, ease: "sine.out" }, 0)
      // The group, not its children: their rise-in owns "translate".
      .to(all(hero, ".hero-lines"), { yPercent: -30, duration: 0.45, ease: "sine.in" }, 0.05)
      // The shade leaves with the words, so the photo is not left dimmed.
      .to(all(hero, ".hero-words"), { autoAlpha: 0, duration: 0.35, ease: "sine.in" }, 0.15);
  }

  if (statement) {
    const words = all(statement, "[data-word]");
    // Dimmed up front: a staggered fromTo only dims each word when its turn starts.
    gsap.set(words, { opacity: 0.14 });
    // The first words light up while the section is still arriving: no blank screen in between.
    scrub(statement, "top 60%")
      .to(words, { opacity: 1, duration: 0.3, stagger: 0.1, ease: "sine.inOut" })
      .to({}, { duration: 0.35 });
  }

  if (room) {
    const [, ...layers] = all(room, "[data-layer]");
    const captions = all(room, "[data-caption]");
    const timeline = scrub(room);
    gsap.set(captions.slice(1), { opacity: 0 });
    // How each layer arrives: paint rolls down, light comes up, the rug unrolls, furniture travels in.
    const shut = (inset: string) => ({ clipPath: `inset(${inset})` });
    const from = [
      shut("0% 0% 100% 0%"),
      {},
      shut("0% 100% 0% 0%"),
      { xPercent: -100 },
      { yPercent: 45 },
      { xPercent: 60 },
      { yPercent: -18, scale: 1.08 },
    ];
    const caption = (i: number, at: number) =>
      timeline
        .to(captions[i - 1], { opacity: 0, duration: 0.2, ease: "sine.in" }, at)
        .fromTo(captions[i], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: "sine.out" }, at + 0.2);
    layers.forEach((layer, i) => {
      const to = "clipPath" in from[i] ? shut("0% 0% 0% 0%") : { xPercent: 0, yPercent: 0, scale: 1 };
      // Opaque early, so the movement is what is seen.
      timeline
        .fromTo(layer, { opacity: 0 }, { opacity: 1, duration: i === 1 ? 0.7 : 0.2, ease: "sine.inOut" }, i + 0.4)
        .fromTo(layer, from[i], { ...to, duration: 0.8, ease: "sine.out" }, i + 0.4);
      caption(i + 1, i + 0.4);
    });
    caption(layers.length + 1, layers.length + 0.6);
    timeline.to({}, { duration: 0.6 });
  }

  if (stack) {
    // Each card steps back while the next one slides over it, and its photo drifts as it arrives.
    const cards = all(stack, "[data-stacked]");
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      scrub(card, "top bottom", "top top").fromTo(card.querySelector("img"), { scale: 1.2 }, { scale: 1, duration: 1 });
      if (next) scrub(next, "top bottom", "top 15%").to(card.firstElementChild, { scale: 0.9 + i * 0.02, duration: 1, ease: "sine.in" });
    });
  }

  if (closing) {
    scrub(closing, "top bottom", "bottom bottom").fromTo(all(closing, ".closing-shape"), { rotate: -14, scale: 0.8 }, { rotate: 8, scale: 1, duration: 1, ease: "sine.out" });
  }

  if (gallery) {
    const track = gallery.querySelector<HTMLElement>(".gallery-track")!;
    const distance = () => sideways(track);
    // The section is as tall as one screen plus the sideways distance, so 1px down is 1px across.
    const size = () => gallery.style.setProperty("--distance", `${distance()}px`);
    size();
    ScrollTrigger.addEventListener("refreshInit", size);
    scrub(gallery).to([...track.children], { x: () => -distance(), duration: 1 });
    // The photos move a little slower than their cards.
    scrub(gallery, "top bottom", "bottom top").fromTo(all(gallery, "img"), { scale: 1.16, xPercent: 6 }, { scale: 1.16, xPercent: -6, duration: 1 });

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", size);
      gallery.style.removeProperty("--distance");
    };
  }
}

/** Where the page must be for this gallery card to sit in the middle of the screen. */
export function scrollForCard(gallery: HTMLElement, card: HTMLElement): number {
  const track = card.closest<HTMLElement>(".gallery-track")!;
  const item = card.parentElement!;
  const distance = sideways(track);
  const across = item.offsetLeft - track.offsetLeft - (track.clientWidth - item.offsetWidth) / 2;
  const top = gallery.getBoundingClientRect().top + window.scrollY;
  return top + Math.min(distance, Math.max(0, across));
}

/** Where the page is when this card has just reached its stacking place, uncovered. */
export function scrollForStacked(card: HTMLElement): number {
  const stickAt = parseFloat(getComputedStyle(card).top) || 0;
  const cards = [...card.parentElement!.children] as HTMLElement[];
  // A stuck element reports where it is stuck, so measure with sticking off.
  cards.forEach((item) => (item.style.position = "static"));
  const top = card.getBoundingClientRect().top + window.scrollY;
  cards.forEach((item) => (item.style.position = ""));
  return top - stickAt;
}

/** Headings appear the first time each is reached. Calm: they only fade. Groups use components/stagger.tsx. */
export function buildReveals(root: HTMLElement, calm = false) {
  for (const el of all(root, "[data-rise]")) {
    if (el.getBoundingClientRect().top <= window.innerHeight) continue;
    gsap.from(el, { opacity: 0, ...(!calm && { y: 32 }), duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  }
}
