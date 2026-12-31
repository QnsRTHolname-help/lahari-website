import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const all = (root: Element, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];

/** A timeline scrubbed while the section scrolls past its sticky stage. */
function scrub(section: Element) {
  return gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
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
  const [hero, statement, room, stack, gallery] = ["hero", "statement", "room", "stack", "gallery"].map(
    (name) => root.querySelector<HTMLElement>(`.${name}`),
  );

  if (hero) {
    scrub(hero)
      .fromTo(all(hero, ".hero-photo"), { scale: 1.3 }, { scale: 1, duration: 1 }, 0)
      .to(all(hero, ".hero-words h1"), { yPercent: -40, duration: 0.7 }, 0.15)
      // The shade leaves with the words, so the photo is not left dimmed.
      .to(all(hero, ".hero-words"), { opacity: 0, duration: 0.7 }, 0.15);
  }

  if (statement) {
    const words = all(statement, "[data-word]");
    // Dimmed up front: a staggered fromTo only dims each word when its turn starts.
    gsap.set(words, { opacity: 0.14 });
    scrub(statement)
      .to(words, { opacity: 1, duration: 0.3, stagger: 0.12 })
      .to({}, { duration: 0.6 });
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
      timeline.to(captions[i - 1], { opacity: 0, duration: 0.2 }, at).fromTo(captions[i], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3 }, at + 0.2);
    layers.forEach((layer, i) => {
      const to = "clipPath" in from[i] ? shut("0% 0% 0% 0%") : { xPercent: 0, yPercent: 0, scale: 1 };
      // Opaque early, so the movement is what is seen.
      timeline
        .fromTo(layer, { opacity: 0 }, { opacity: 1, duration: i === 1 ? 0.7 : 0.15 }, i + 0.4)
        .fromTo(layer, from[i], { ...to, duration: 0.75, ease: "power2.out" }, i + 0.4);
      caption(i + 1, i + 0.4);
    });
    caption(layers.length + 1, layers.length + 0.6);
    timeline.to({}, { duration: 0.6 });
  }

  if (stack) {
    // Each card steps back while the next one slides over it.
    const cards = all(stack, "[data-stacked]");
    cards.slice(0, -1).forEach((card, i) => {
      gsap.to(card.firstElementChild, {
        scale: 0.9 + i * 0.02,
        ease: "none",
        scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 20%", scrub: true },
      });
    });
  }

  if (gallery) {
    const track = gallery.querySelector<HTMLElement>(".gallery-track")!;
    const distance = () => sideways(track);
    // The section is as tall as one screen plus the sideways distance, so 1px down is 1px across.
    const size = () => gallery.style.setProperty("--distance", `${distance()}px`);
    size();
    ScrollTrigger.addEventListener("refreshInit", size);
    scrub(gallery).to([...track.children], { x: () => -distance(), duration: 1 });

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

/** Photos unmask and text rises the first time each is reached. */
export function buildReveals(root: HTMLElement) {
  const below = (selector: string) => all(root, selector).filter((el) => el.getBoundingClientRect().top > window.innerHeight);
  const once = (el: Element) => ({ trigger: el, start: "top 88%", once: true });

  below("[data-rise]").forEach((el) => gsap.from(el, { opacity: 0, y: 32, duration: 0.8, ease: "power3.out", scrollTrigger: once(el) }));
  below("[data-mask]").forEach((el) =>
    gsap.fromTo(
      el,
      { clipPath: "inset(14% 10% 14% 10%)", opacity: 0 },
      { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: once(el) },
    ),
  );
}
