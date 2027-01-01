"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { buttonClass } from "../../../../site/components/button";

const BUTTON_STYLES = {
  primary: buttonClass("primary"),
  secondary: buttonClass("secondary"),
  // The site has no button for deleting, so only the colour is set here.
  danger: buttonClass("secondary", "text-cream [--edge:var(--glass-edge-tinted)] [--fill:var(--color-error)] hover:[--fill:var(--color-error)]"),
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_STYLES;
  compact?: boolean; // for several buttons in one row on a phone
};

export function Button({ variant = "secondary", compact = false, className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`${BUTTON_STYLES[variant]} ${compact ? "min-h-12 min-w-12 px-3" : ""} ${className}`}
      {...props}
    />
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-linen px-3 whitespace-nowrap text-cocoa">{children}</span>;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-heading">{title}</h1>
      {children}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl border-2 border-error bg-cream p-3 text-error">
      {children}
    </p>
  );
}

export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="grid justify-items-start gap-3">
      <ErrorNote>{message}</ErrorNote>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}

type DialogProps = { title: string; onClose: () => void; children: ReactNode; full?: boolean };

// The browser's own dialog keeps keyboard focus inside and closes on Escape.
// "full" fills a phone screen, for forms, and stays solid so they are easy to read.
export function Dialog({ title, onClose, children, full = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        // A file picker's own cancel event bubbles up to here too.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      className={`m-auto text-ink backdrop:bg-ink/60 ${
        full
          ? "h-dvh max-h-none w-full max-w-none bg-cream sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-[2rem]"
          : "glass-float w-[calc(100%-2rem)] max-w-md rounded-[2rem]"
      }`}
    >
      {children}
    </dialog>
  );
}

type ConfirmProps = {
  title: string;
  children: ReactNode;
  cancelLabel: string;
  // Left out when there is nothing to confirm, only something to read.
  confirmLabel?: string;
  onConfirm?: () => void;
  busy?: boolean;
  onCancel: () => void;
};

export function Confirm({ title, children, confirmLabel, cancelLabel, busy = false, onConfirm, onCancel }: ConfirmProps) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <div className="grid gap-4 p-5">
        <h2 className="text-[1.75rem] leading-9">{title}</h2>
        <div className="grid gap-3">{children}</div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onCancel} autoFocus>
            {cancelLabel}
          </Button>
          {confirmLabel && (
            <Button variant="danger" onClick={onConfirm} disabled={busy}>
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
