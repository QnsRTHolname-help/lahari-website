"use client";

import { useEffect, useRef, type ReactNode } from "react";

const JITTER = 8; // px of scrolling to ignore, so a resting thumb does not flicker the bar

export function HeaderBar({ children }: { children: ReactNode }) {
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = Math.max(0, window.scrollY); // iOS goes below 0 when it bounces
      if (Math.abs(now - last) < JITTER) return;
      bar.current?.toggleAttribute("data-hidden", now > last && now > bar.current.offsetHeight);
      last = now;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header ref={bar} className="site-header" style={{ viewTransitionName: "site-header" }}>
      {children}
    </header>
  );
}
