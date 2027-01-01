import { type ReactNode, ViewTransition } from "react";

// app/(site)/template.tsx uses this between main sections. Wrap a nested page in it to animate moves inside a section.
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
