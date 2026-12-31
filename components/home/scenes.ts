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
      .to(all(hero, ".hero-words h1"), { yPercent: -45, duration: 0.45, ease: "sine.in" }, 0.05)
      // The shade leaves with the words, so the photo is not left dimmed.
      .to(all(hero, ".hero-words"), { opacity: 0, duration: 0.35, ease: "sine.in" }, 0.15);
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
    const steps = all(room, "[data-step]");
    const pieces = all(room, "[data-piece]"); // back to front
    const [bare, shaded] = all(room, "[data-room]");
    const group = all(room, ".room-pieces");
    const shade = all(room, "[data-shade]"); // on the rug, from what stands on it
    const timeline = scrub(room);
    gsap.set(steps.slice(1), { opacity: 0 });
    const say = (i: number, at: number) =>
      timeline
        .to(steps[i - 1], { opacity: 0, y: -24, duration: 0.25, ease: "sine.in" }, at)
        .fromTo(steps[i], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "sine.out" }, at + 0.22);

    // 1 to 2: the furniture lifts out, nearest first, and takes its shadows along.
    say(1, 0.55);
    timeline
      .to([...pieces].reverse(), { yPercent: -32, duration: 0.7, stagger: 0.1, ease: "power2.in" }, 0.45)
      .to([...pieces].reverse(), { opacity: 0, duration: 0.3, stagger: 0.1, ease: "sine.in" }, 0.8)
      .to(shaded, { opacity: 0, duration: 0.8, ease: "sine.inOut" }, 0.7)
      .to(shade, { opacity: 0, duration: 0.5, ease: "sine.inOut" }, 0.65)
      // 2 to 3: the room sinks away while the furniture comes back, to the middle of the empty page.
      .to(bare, { opacity: 0, yPercent: 7, scale: 0.94, duration: 0.7, ease: "sine.inOut" }, 2.3)
      .set(group, { xPercent: -7, yPercent: -9, scale: 1.14 }, 2.2)
      .to(pieces, { yPercent: 0, duration: 0.7, stagger: 0.1, ease: "power2.out" }, 2.45)
      .to(pieces, { opacity: 1, duration: 0.3, stagger: 0.1, ease: "sine.out" }, 2.45)
      .to(shade, { opacity: 1, duration: 0.5, ease: "sine.inOut" }, 3);
    say(2, 2.35);
    // 3 to 4: the room rises round it again.
    say(3, 4.35);
    timeline
      .to(group, { xPercent: 0, yPercent: 0, scale: 1, duration: 0.9, ease: "power2.inOut" }, 4.25)
      .to(bare, { opacity: 1, yPercent: 0, scale: 1, duration: 0.7, ease: "power2.inOut" }, 4.25)
      // The shadows only once the furniture stands where it throws them.
      .to(shaded, { opacity: 1, duration: 0.4, ease: "sine.inOut" }, 4.95)
      .to({}, { duration: 0.6 });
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

/** Photos unmask and text rises the first time each is reached. Calm: they only fade. */
export function buildReveals(root: HTMLElement, calm = false) {
  const below = (selector: string) => all(root, selector).filter((el) => el.getBoundingClientRect().top > window.innerHeight);
  const once = (el: Element) => ({ trigger: el, start: "top 88%", once: true });

  if (calm) {
    below("[data-rise], [data-mask]").forEach((el) => gsap.from(el, { opacity: 0, duration: 0.6, scrollTrigger: once(el) }));
    return;
  }

  below("[data-rise]").forEach((el) => gsap.from(el, { opacity: 0, y: 32, duration: 0.8, ease: "power3.out", scrollTrigger: once(el) }));
  below("[data-mask]").forEach((el) =>
    gsap.fromTo(
      el,
      { clipPath: "inset(14% 10% 14% 10%)", opacity: 0 },
      { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: once(el) },
    ),
  );
}
