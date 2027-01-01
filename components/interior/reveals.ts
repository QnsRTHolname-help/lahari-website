import { gsap } from "gsap";

/** Photos unmask and text rises the first time each is reached, as on the home page. */
export function buildReveals(root: HTMLElement) {
  const below = (selector: string) =>
    [...root.querySelectorAll<HTMLElement>(selector)].filter((el) => el.getBoundingClientRect().top > window.innerHeight);
  const once = (el: Element) => ({ trigger: el, start: "top 88%", once: true });

  below("[data-rise]").forEach((el) => gsap.from(el, { opacity: 0, y: 24, duration: 0.62, ease: "power3.out", scrollTrigger: once(el) }));
  below("[data-mask]").forEach((el) =>
    gsap.fromTo(
      el,
      { clipPath: "inset(14% 10% 14% 10%)", opacity: 0 },
      { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, duration: 0.62, ease: "power3.out", scrollTrigger: once(el) },
    ),
  );
}
