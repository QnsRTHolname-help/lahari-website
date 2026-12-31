"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { SavedContent } from "../../../lib/admin/contract";
import { checkPageContent, CONTENT_FIELDS, fieldsOf, PAGES, type ContentField, type PageName } from "../../../lib/page-content";
import { AdminError } from "../_lib/admin-client";
import { client } from "../_lib/client";
import { describe, Field, INPUT_STYLE } from "./field";
import { PhotoPicker } from "./photo-picker";
import { Badge, Button, ErrorNote, LoadFailed, PageTitle } from "./ui";
import { messageOf, useLoaded } from "./use-loaded";

const loadContent = () => client.content();
const pageNames = Object.keys(PAGES) as PageName[];
const pageOf = (key: string) => pageNames.find((page) => key in PAGES[page].fields)!;

export function ContentScreen() {
  const { data, setData, error, retry } = useLoaded(loadContent);
  return (
    <>
      <PageTitle title="Page words and photos" />
      {error ? (
        <LoadFailed message={error} onRetry={retry} />
      ) : data ? (
        <ContentForm saved={data} onSaved={setData} />
      ) : (
        <p role="status">Loading…</p>
      )}
    </>
  );
}

function ContentForm({ saved, onSaved }: { saved: SavedContent; onSaved: (saved: SavedContent) => void }) {
  const [page, setPage] = useState<PageName>("home");
  // Only what differs from the saved values, across all pages, so changing page loses nothing.
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<"saving" | "photos" | null>(null);
  const [done, setDone] = useState(false);
  const count = Object.keys(changes).length;

  useWarnBeforeLeaving(count > 0 || busy !== null);

  function change(key: string, value: string) {
    setDone(false);
    setChanges((current) => {
      const others = Object.fromEntries(Object.entries(current).filter(([other]) => other !== key));
      return value === saved.values[key] ? others : { ...others, [key]: value };
    });
  }

  function showErrors(found: Record<string, string>) {
    setErrors(found);
    const first = [...CONTENT_FIELDS.keys()].find((key) => key in found);
    if (!first) return;
    setPage(pageOf(first));
    // The field may be on a page that is only now being shown.
    requestAnimationFrame(() => document.getElementById(`content-${first}`)?.focus());
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const found = checkPageContent(changes);
    setProblem(null);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy("saving");
    try {
      onSaved(await client.saveContent(changes));
      setChanges({});
      setDone(true);
    } catch (failure) {
      setProblem(messageOf(failure));
      if (failure instanceof AdminError) showErrors(failure.fields);
    }
    setBusy(null);
  }

  return (
    <form onSubmit={save} noValidate className="grid max-w-2xl gap-6 pb-32">
      <div className="grid gap-2">
        <Field id="page" label="Page">
          <select id="page" className={INPUT_STYLE} value={page} onChange={(event) => setPage(event.target.value as PageName)}>
            {pageNames.map((name) => (
              <option key={name} value={name}>
                {PAGES[name].title}
              </option>
            ))}
          </select>
        </Field>
        <a href={PAGES[page].path} target="_blank" className="flex min-h-12 items-center justify-self-start underline underline-offset-4">
          See it on the website
        </a>
      </div>

      {fieldsOf(page).map((field) => (
        <ContentInput
          key={field.key}
          field={field}
          value={changes[field.key] ?? saved.values[field.key]}
          isSample={saved.samples.includes(field.key) && !(field.key in changes)}
          error={errors[field.key]}
          onChange={(value) => change(field.key, value)}
          onBusy={(adding) => setBusy(adding ? "photos" : null)}
        />
      ))}

      <div className="glass-float fixed inset-x-2 bottom-2 z-10 rounded-[2rem] p-2 lg:left-[17.5rem]">
        <div className="mx-auto grid max-w-5xl gap-2">
          {problem && <ErrorNote>{problem}</ErrorNote>}
          <p role="status" className="px-4 empty:hidden">{done && "Saved. The website shows it now."}</p>
          <Button type="submit" variant="primary" disabled={busy !== null || count === 0}>
            {busy === "saving"
              ? "Saving…"
              : busy === "photos"
                ? "Adding photo…"
                : count === 0
                  ? "No changes to save"
                  : `Save ${count} change${count === 1 ? "" : "s"}`}
          </Button>
        </div>
      </div>
    </form>
  );
}

type InputProps = {
  field: ContentField;
  value: string;
  isSample: boolean;
  error?: string;
  onChange: (value: string) => void;
  onBusy: (busy: boolean) => void;
};

function ContentInput({ field: { key, label, kind, hint, optional }, value, isSample, error, onChange, onBusy }: InputProps) {
  const id = `content-${key}`;
  const shared = {
    ...describe(id, hint, error),
    className: INPUT_STYLE,
    value,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {isSample && (
        <p>
          <Badge>Sample</Badge>
        </p>
      )}
      {kind === "photo" ? (
        <PhotoPicker
          id={id}
          label={label}
          single
          optional={optional}
          photos={value === "" ? [] : [value]}
          onChange={(update) => onChange(update(value === "" ? [] : [value])[0] ?? "")}
          onBusy={onBusy}
        />
      ) : kind === "long" ? (
        <textarea rows={3} {...shared} />
      ) : (
        <input type="text" autoComplete="off" {...shared} />
      )}
    </Field>
  );
}

const WARNING = "Leave without saving? Your changes will be lost.";

// Covers closing or refreshing the tab, and the admin menu's own links.
function useWarnBeforeLeaving(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest("a");
      if (!link || link.target === "_blank" || window.confirm(WARNING)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);
}
