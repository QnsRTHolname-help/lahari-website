"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** The element to render, for example "ul". */
  as?: ElementType;
  className?: string;
  /** For the first screen: plays when the page opens, not on scroll. */
  onLoad?: boolean;
};

/**
 * Its direct children rise in one after another, once, as the group scrolls into view.
 * They are only hidden after this script runs, so they always show without it.
 */
export function Stagger({ children, as: Tag = "div", className = "", onLoad = false }: Props) {
  const group = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = group.current;
    // Already on screen: hiding it now would make it blink.
    if (onLoad || !el || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.stagger = "wait";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.stagger = "play";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      delete el.dataset.stagger;
    };
  }, [onLoad]);

  return (
    <Tag ref={group} className={className} data-stagger={onLoad ? "play" : undefined}>
      {children}
    </Tag>
  );
}
