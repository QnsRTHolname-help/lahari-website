"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./reduced-motion";

/** Smooth wheel scrolling, unless the visitor asks for less motion. Touch, keyboard and anchor links stay the browser's own. */
export function useSmoothScroll() {
  const smooth = useRef<Lenis>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ anchors: true, virtualScroll: () => !document.querySelector("dialog[open]") });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    smooth.current = lenis;
    // A key press ends a wheel glide, so the glide does not undo where the key goes.
    const halt = () => {
      if (lenis.isScrolling !== "smooth") return;
      lenis.stop();
      lenis.start();
    };
    window.addEventListener("keydown", halt, true);
    return () => {
      window.removeEventListener("keydown", halt, true);
      smooth.current = null;
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return smooth;
}
