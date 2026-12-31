import type { ReactNode } from "react";

export const INPUT_STYLE =
  "min-h-12 w-full rounded-lg border border-ink/50 bg-white px-3 py-2 text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-red-800";

export const describe = (id: string, hint?: string, error?: string) => ({
  id,
  "aria-invalid": error !== undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

type Props = { id: string; label: string; hint?: string; error?: string; children: ReactNode };

export function Field({ id, label, hint, error, children }: Props) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-base">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="font-medium text-red-900">
          {error}
        </p>
      )}
    </div>
  );
}
