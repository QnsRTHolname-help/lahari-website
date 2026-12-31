/** True when the visitor's device asks for less motion. They get simple fades: nothing slides, zooms or turns. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
