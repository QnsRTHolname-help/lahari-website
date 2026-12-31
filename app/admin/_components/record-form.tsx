"use client";

import { useState, type FormEvent } from "react";
import { checkRecord, type AdminCategory, type AdminInput, type AdminResource, type FieldErrors } from "../../../lib/admin/contract";
import { formatRupees } from "../../../lib/money";
import { AdminError } from "../_lib/admin-client";
import { client } from "../_lib/client";
import { parsePrice, slugFrom } from "../_lib/format";
import { describe, Field, INPUT_STYLE } from "./field";
import { PhotoPicker } from "./photo-picker";
import { nameOf, RECORDS, type AnyRecord, type FieldConfig } from "./record-config";
import { Button, Confirm, Dialog, ErrorNote } from "./ui";
import { messageOf } from "./use-loaded";

type Draft = { text: Record<string, string>; photos: string[]; visible: boolean };

function draftOf(fields: FieldConfig[], item: AnyRecord | null, categoryId: number | null): Draft {
  const values = (item ?? {}) as Record<string, unknown>;
  const text = Object.fromEntries(
    fields.filter(({ type }) => type !== "photo" && type !== "photos").map(({ name }) => [name, String(values[name] ?? "")]),
  );
  if (!item && categoryId !== null) text.categoryId = String(categoryId);
  return {
    text,
    photos: item ? ("photos" in item ? item.photos : [item.photo]) : [],
    visible: item?.visible ?? true,
  };
}

function inputOf(fields: FieldConfig[], draft: Draft): Record<string, unknown> {
  const entries = fields.map(({ name, type }): [string, unknown] => {
    if (type === "photos") return [name, draft.photos];
    if (type === "photo") return [name, draft.photos[0] ?? ""];
    if (type === "price") return [name, parsePrice(draft.text[name])];
    if (type === "category") return [name, Number(draft.text[name])];
    return [name, draft.text[name].trim()];
  });
  return { ...Object.fromEntries(entries), visible: draft.visible };
}

type Props = {
  resource: AdminResource;
  item: AnyRecord | null; // null to add a new one
  categories: AdminCategory[];
  categoryId: number | null;
  onClose: () => void;
  onSaved: (item: AnyRecord) => void;
};

export function RecordForm({ resource, item, categories, categoryId, onClose, onSaved }: Props) {
  const { fields, noun } = RECORDS[resource];
  const [initial] = useState(() => draftOf(fields, item, categoryId));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<"saving" | "photos" | null>(null);
  const [slugEdited, setSlugEdited] = useState(item !== null);
  const [confirmingClose, setConfirmingClose] = useState(false);

  const title = item ? `Edit ${nameOf(item)}` : `Add ${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun}`;
  const unsaved = busy !== null || JSON.stringify(draft) !== JSON.stringify(initial);
  const close = () => (unsaved ? setConfirmingClose(true) : onClose());

  function setText(name: string, value: string) {
    if (name === "slug") setSlugEdited(true);
    setDraft((current) => ({
      ...current,
      text: { ...current.text, [name]: value, ...(name === "name" && "slug" in current.text && !slugEdited && { slug: slugFrom(value) }) },
    }));
  }

  function showErrors(found: FieldErrors) {
    setErrors(found);
    const first = fields.find(({ name }) => name in found);
    if (first) document.getElementById(`field-${first.name}`)?.focus();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const input = inputOf(fields, draft);
    const found = checkRecord(resource, input);
    setProblem(null);
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy("saving");
    try {
      const checked = input as unknown as AdminInput<AdminResource>;
      onSaved(item ? await client.update(resource, item.id, checked) : await client.create(resource, checked));
    } catch (error) {
      setProblem(messageOf(error));
      if (error instanceof AdminError) showErrors(error.fields);
      setBusy(null);
    }
  }

  function control({ name, label, type, hint }: FieldConfig) {
    const id = `field-${name}`;
    const shared = { ...describe(id, hint, errors[name]), className: INPUT_STYLE, value: draft.text[name] };
    switch (type) {
      case "photo":
      case "photos":
        return (
          <PhotoPicker
            id={id}
            label={label}
            single={type === "photo"}
            photos={draft.photos}
            onChange={(update) => setDraft((current) => ({ ...current, photos: update(current.photos) }))}
            onBusy={(adding) => setBusy(adding ? "photos" : null)}
          />
        );
      case "long":
        return <textarea {...shared} rows={4} onChange={(event) => setText(name, event.target.value)} />;
      case "category":
      case "kind":
        return (
          <select {...shared} onChange={(event) => setText(name, event.target.value)}>
            <option value="">Choose one</option>
            {type === "kind" ? (
              <>
                <option value="furniture">Furniture</option>
                <option value="interior">Interior</option>
              </>
            ) : (
              categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))
            )}
          </select>
        );
      default:
        return (
          <input
            {...shared}
            type="text"
            autoComplete="off"
            inputMode={type === "price" ? "numeric" : undefined}
            autoCapitalize={type === "tag" ? "characters" : type === "slug" ? "none" : undefined}
            onChange={(event) => setText(name, type === "tag" ? event.target.value.toUpperCase() : event.target.value)}
          />
        );
    }
  }

  function hintFor(field: FieldConfig): string | undefined {
    if (field.type === "price") {
      const price = parsePrice(draft.text.price);
      return price > 0 ? `Shows as ${formatRupees(price)}` : undefined;
    }
    // A new category has no shared links to break.
    return field.type === "slug" && !item ? "Small letters, numbers and hyphens." : field.hint;
  }

  return (
    <Dialog title={title} onClose={close} full>
      <form onSubmit={save} noValidate className="grid">
        <div className="glass-float sticky top-2 z-10 mx-2 mt-2 flex items-center justify-between gap-3 rounded-[2rem] py-2 pr-2 pl-5">
          <h2 className="min-w-0 text-[1.75rem] leading-9 break-words">{title}</h2>
          <Button onClick={close}>Close</Button>
        </div>
        <div className="grid gap-5 p-4">
          {fields.map((field) => {
            const withHint = { ...field, hint: hintFor(field) };
            return (
              <Field key={field.name} id={`field-${field.name}`} label={field.label} hint={withHint.hint} error={errors[field.name]}>
                {control(withHint)}
              </Field>
            );
          })}
          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              className="size-6 accent-clay"
              checked={draft.visible}
              onChange={(event) => setDraft((current) => ({ ...current, visible: event.target.checked }))}
            />
            Show on the website
          </label>
          {problem && <ErrorNote>{problem}</ErrorNote>}
        </div>
        <div className="glass-float sticky bottom-2 mx-2 mb-2 rounded-[2rem] p-2">
          <Button type="submit" variant="primary" className="w-full" disabled={busy !== null}>
            {busy === "saving" ? "Saving…" : busy === "photos" ? "Adding photos…" : "Save"}
          </Button>
        </div>
      </form>
      {confirmingClose && (
        <Confirm
          title="Close without saving?"
          confirmLabel="Close without saving"
          cancelLabel="Keep editing"
          onConfirm={onClose}
          onCancel={() => setConfirmingClose(false)}
        >
          <p>Your changes will be lost.</p>
        </Confirm>
      )}
    </Dialog>
  );
}
