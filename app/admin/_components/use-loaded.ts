"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminError } from "../_lib/admin-client";

export const messageOf = (error: unknown): string =>
  error instanceof AdminError ? error.message : "Something went wrong. Try again.";

// Loads once when the screen opens. "load" must be the same function on every render.
export function useLoaded<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    load().then(
      (loaded) => current && setData(loaded),
      (failure: unknown) => current && setError(messageOf(failure)),
    );
    return () => {
      current = false;
    };
  }, [load, attempt]);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((count) => count + 1);
  }, []);
  return { data, setData, error, retry };
}
