"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useSmoothScroll } from "../use-smooth-scroll";
import { buildReveals, buildScenes, scrollForCard, scrollForStacked } from "./scenes";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CALM = "(prefers-reduced-motion: reduce)";

// The page is short until the scenes are built, so the browser's own restore lands in the wrong place
// after Back. The position is kept on leaving and put back once the page has its full height.
const PLACE = "home-place";
let wentBack = false;
let firstMount = true;
if (typeof window !== "undefined") window.addEventListener("popstate", () => (wentBack = location.pathname === "/"));

/** The document itself was reached by Back or Forward, and it was the home page. */
function loadedByBack(): boolean {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return entry?.type === "back_forward" && new URL(entry.name).pathname === "/";
}

// Storage throws when site data is blocked. Losing the place is all that may cost.
function keepPlace() {
  try {
    sessionStorage.setItem(PLACE, String(window.scrollY));
  } catch {}
}

function takePlace(): string | null {
  try {
    const saved = sessionStorage.getItem(PLACE);
    sessionStorage.removeItem(PLACE);
    return saved;
  } catch {
    return null;
  }
}

function returnToPlace() {
  const back = wentBack || (firstMount && loadedByBack());
  wentBack = false;
  firstMount = false;
  const saved = takePlace();
  if (saved === null || !back) return;
  // Two frames: after the browser's and the router's own attempts.
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: Number(saved), behavior: "instant" })));
}

/** Everything that moves on the home page. The children are complete without it. */
export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useGSAP(
    () => {
      const home = root.current!;
      const media = gsap.matchMedia();
      // A short landscape phone has no room to pin a scene, and reduced motion asks for none.
      media.add({ all: "all", tall: "(min-height: 34rem)", calm: CALM }, (context) => {
        const { tall, calm } = context.conditions!;
        buildReveals(home, calm);
        if (!tall || calm) return;
        home.dataset.motion = "";
        ScrollTrigger.config({ ignoreMobileResize: true });
        const cleanup = buildScenes(home);
        ScrollTrigger.refresh();
        return () => {
          cleanup?.();
          delete home.dataset.motion;
        };
      });
      returnToPlace();
    },
    { scope: root },
  );

  const smooth = useSmoothScroll();

  // The top bar hides on the way down and returns on the way up; the line shows progress.
  useEffect(() => {
    const home = root.current!;
    const bar = home.querySelector<HTMLElement>(".home-bar");
    const line = home.querySelector<HTMLElement>(".progress");
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (line) line.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (Math.abs(y - last) < 8) return;
      bar?.toggleAttribute("data-hidden", y > last && y > 120);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Focus brings a card into view, and a tap grows its photo into the next page.
  useEffect(() => {
    const home = root.current!;
    const gallery = home.querySelector<HTMLElement>(".gallery");
    let overlay: HTMLElement | undefined;
    let timer: number | undefined;
    const card = (event: Event) => (event.target as Element).closest<HTMLAnchorElement>("[data-expand]");

    const jump = (top: number) => {
      if (smooth.current) smooth.current.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo({ top, behavior: "instant" });
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      if (!("motion" in home.dataset) || !target.matches(":focus-visible")) return;
      if (gallery && target.matches("[data-expand]")) jump(scrollForCard(gallery, target));
      // A stacked card may be covered by the ones after it.
      const stacked = target.closest<HTMLElement>("[data-stacked]");
      if (stacked) jump(scrollForStacked(stacked));
    };
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest("a[href]")) keepPlace();
      const target = card(event);
      if (!target || window.matchMedia(CALM).matches || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (overlay) return;
      const image = target.querySelector("img")!;
      const box = target.getBoundingClientRect();
      overlay = image.cloneNode() as HTMLImageElement;
      overlay.className = "expand";
      overlay.style.transform = "none"; // the scroll scene moves the original
      overlay.setAttribute("alt", "");
      home.appendChild(overlay);
      const go = () => router.push(target.getAttribute("href")!);
      const inset = `inset(${box.top}px ${window.innerWidth - box.right}px ${window.innerHeight - box.bottom}px ${box.left}px)`;
      overlay
        .animate([{ clipPath: inset }, { clipPath: "inset(0px 0px 0px 0px)" }], { duration: 450, easing: "cubic-bezier(0.32, 0.72, 0, 1)" })
        .finished.then(go, go);
      // If the page never arrives, do not leave the photo covering this one.
      timer = window.setTimeout(() => {
        overlay?.remove();
        overlay = undefined;
      }, 6000);
    };

    home.addEventListener("focusin", onFocus);
    home.addEventListener("click", onClick);
    return () => {
      home.removeEventListener("focusin", onFocus);
      home.removeEventListener("click", onClick);
      window.clearTimeout(timer);
      overlay?.remove();
    };
  }, [router, smooth]);

  return (
    <div ref={root} className="home">
      <div className="progress" aria-hidden="true" />
      {children}
    </div>
  );
}
