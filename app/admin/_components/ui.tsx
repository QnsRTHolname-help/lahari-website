"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

const BUTTON_STYLES = {
  primary: "bg-ink text-cream hover:bg-ink/85",
  secondary: "border border-ink/50 bg-transparent text-ink hover:bg-ink/5",
  danger: "bg-red-800 text-white hover:bg-red-900",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_STYLES;
  compact?: boolean; // for several buttons in one row on a phone
};

export function Button({ variant = "secondary", compact = false, className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`min-h-12 min-w-12 cursor-pointer rounded-lg font-medium disabled:cursor-not-allowed disabled:opacity-40 ${compact ? "px-2.5" : "px-4"} ${BUTTON_STYLES[variant]} ${className}`}
      {...props}
    />
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded border border-ink/40 px-2 text-base whitespace-nowrap">{children}</span>;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {children}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border-2 border-red-800 p-3 text-red-900">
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
// "full" fills a phone screen, for forms.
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
      className={`m-auto bg-cream text-ink backdrop:bg-ink/60 ${
        full
          ? "h-dvh max-h-none w-full max-w-none sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-xl"
          : "w-[calc(100%-2rem)] max-w-md rounded-xl"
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
        <h2 className="text-2xl font-semibold">{title}</h2>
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
