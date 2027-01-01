"use client";

import { motion, useAnimationControls, type Variants } from "framer-motion";
import { useEffect, useRef } from "react";
import { photoUrl } from "../../lib/photos";
import { Button } from "../button";

// Movement only, so the words are there even if the script never arrives.
const STAGGER: Variants = { out: {}, in: { transition: { staggerChildren: 0.12 } } };
const RISE: Variants = { out: { y: 32 }, in: { y: 0, transition: { type: "spring", bounce: 0.2, duration: 0.9 } } };

type Props = {
  title: string;
  text: string;
  cta: { label: string; href: string };
  more: string;
  photo: string;
  alt: string;
  ring: string[];
};

/** The headline above the main photo, with work photos circling it in WebGL. */
export function Hero({ title, text, cta, more, photo, alt, ring }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const entrance = useAnimationControls();
  const urls = ring.map((name) => photoUrl(name, 800)).join(" ");

  // The entrance waits for the doors, so that it is seen.
  useEffect(() => {
    const intro = document.querySelector<HTMLDialogElement>("dialog#intro");
    const play = () => void entrance.start("in");
    if (!intro?.open) return play();
    intro.addEventListener("close", play, { once: true });
    return () => intro.removeEventListener("close", play);
  }, [entrance]);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./ring")
      .then(({ startRing }) => {
        if (!gone) stop = startRing(canvas.current!, image.current!, urls.split(" "));
      })
      // shortcut: without WebGL only the main photo shows; add a still fallback if visitors need one.
      .catch((error) => console.warn("Photo ring is off:", error));
    return () => {
      gone = true;
      stop?.();
    };
  }, [urls]);

  return (
    <motion.section className="hero" aria-labelledby="headline" variants={STAGGER} initial="out" animate={entrance}>
      <div className="hero-words">
        <motion.h1 id="headline" className="display" variants={RISE}>
          {title}
        </motion.h1>
        <motion.p variants={RISE}>{text}</motion.p>
        <motion.div className="hero-actions" variants={RISE}>
          <Button href={cta.href} rel="noopener">
            {cta.label}
          </Button>
          <Button href="/interior" variant="secondary">
            {more}
          </Button>
        </motion.div>
      </div>
      <motion.div className="orbit" variants={RISE}>
        {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload; no image service */}
        <img
          ref={image}
          className="orbit-photo cut"
          src={photoUrl(photo, 800)}
          srcSet={`${photoUrl(photo, 800)} 800w, ${photoUrl(photo, 1600)} 1600w`}
          sizes="(min-width: 64rem) 22rem, 60vw"
          alt={alt}
          fetchPriority="high"
        />
        <canvas ref={canvas} className="orbit-ring" aria-hidden="true" />
      </motion.div>
    </motion.section>
  );
}
