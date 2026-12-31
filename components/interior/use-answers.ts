import { useMemo, useSyncExternalStore } from "react";
import { restoreAnswers, type Answers, type Area } from "../../lib/calculator";

const KEY = "lahari-interior-answers";
const listeners = new Set<() => void>();
let unsaved: string | null = null; // used when the browser blocks storage

function read(): string | null {
  try {
    return localStorage.getItem(KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
}

function write(answers: Answers) {
  unsaved = JSON.stringify(answers);
  try {
    localStorage.setItem(KEY, unsaved);
  } catch {
    // Answers then last until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// The visitor's calculator answers, kept in this browser only.
export function useAnswers(areas: Area[]): [Answers, (answers: Answers) => void] {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  return [useMemo(() => restoreAnswers(saved, areas), [saved, areas]), write];
}
