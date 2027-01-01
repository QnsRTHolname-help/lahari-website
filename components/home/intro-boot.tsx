"use client";

import { useLayoutEffect } from "react";

/** The inline script does not run when the home page is reached from another page, so run it here. */
export function IntroBoot({ script }: { script: string }) {
  useLayoutEffect(() => {
    const { lahariArrive } = window as Window & { lahariArrive?: () => void };
    if (lahariArrive) lahariArrive();
    else new Function(script)();
  }, [script]);
  return null;
}
