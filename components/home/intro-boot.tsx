"use client";

import { useLayoutEffect } from "react";
import type { Opening } from "./intro-script";

/**
 * The inline script does not run when the home page is reached from another page, so run it here.
 * Only when it has opened the intro and wants the 3D doors is three.js loaded.
 */
export function IntroBoot({ script }: { script: string }) {
  useLayoutEffect(() => {
    const intro = window as Window & { lahariArrive?: () => void; lahariOpening?: Opening };
    if (intro.lahariArrive) intro.lahariArrive();
    else new Function(script)();
    const opening = intro.lahariOpening;
    delete intro.lahariOpening;
    if (!opening) return;
    const canvas = document.querySelector<HTMLCanvasElement>("#intro canvas")!;
    Promise.all([import("./opening-3d"), opening.model])
      .then(([{ buildOpening }, model]) => buildOpening(canvas, model, opening.signal, opening.fail))
      .then(opening.ready, opening.fail);
  }, [script]);
  return null;
}
