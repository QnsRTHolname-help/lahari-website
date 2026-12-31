"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminCategory, AdminResource } from "../../../lib/admin/contract";
import { client } from "../_lib/client";
import { AdminPhoto } from "./admin-photo";
import { Field, INPUT_STYLE } from "./field";
import { coverOf, groupOf, groupsFor, nameOf, RECORDS, type AnyRecord } from "./record-config";
import { RecordForm } from "./record-form";
import { Badge, Button, Confirm, ErrorNote, LoadFailed, PageTitle } from "./ui";
import { messageOf, useLoaded } from "./use-loaded";

type Loaded = { items: AnyRecord[]; categories: AdminCategory[] };

export function RecordScreen({ resource }: { resource: AdminResource }) {
  const { title, noun, usesCategories, detail } = RECORDS[resource];
  const load = useCallback(async (): Promise<Loaded> => {
    const [items, categories] = await Promise.all([
      client.list(resource) as Promise<AnyRecord[]>,
      usesCategories ? client.list("categories") : [],
    ]);
    return { items, categories: categories.filter(({ kind }) => kind === usesCategories) };
  }, [resource, usesCategories]);
  const { data, setData, error, retry } = useLoaded(load);

  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState<AnyRecord | "new" | null>(null);
  const [deleting, setDeleting] = useState<AnyRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const orderSaves = useRef(Promise.resolve());

  const setItems = (update: (items: AnyRecord[]) => AnyRecord[]) =>
    setData((current) => current && { ...current, items: update(current.items) });

  function report(done: string | null, failed: string | null = null) {
    setMessage(done);
    setProblem(failed);
  }

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  if (error) {
    return (
      <>
        <PageTitle title={title} />
        <LoadFailed message={error} onRetry={retry} />
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageTitle title={title} />
        <p role="status">Loading…</p>
      </>
    );
  }

  const { items, categories } = data;
  const groups = groupsFor(resource, categories).filter(({ key }) => filter === "" || key === filter);

  function saved(item: AnyRecord) {
    const isNew = !items.some(({ id }) => id === item.id);
    setItems((current) => (isNew ? [...current, item] : current.map((other) => (other.id === item.id ? item : other))));
    // A new record must not vanish behind the chosen filter.
    if (filter !== "" && groupOf(item) !== filter) setFilter(groupOf(item));
    setEditing(null);
    report(`${nameOf(item)} ${isNew ? "added" : "saved"}.`);
  }

  async function toggle(item: AnyRecord) {
    try {
      const updated = await client.update(resource, item.id, { visible: !item.visible });
      setItems((current) => current.map((other) => (other.id === item.id ? updated : other)));
      report(`${nameOf(item)} is now ${updated.visible ? "shown on" : "hidden from"} the website.`);
    } catch (failure) {
      report(null, messageOf(failure));
    }
  }

  async function remove(item: AnyRecord) {
    setBusy(true);
    try {
      await client.remove(resource, item.id);
      setItems((current) => current.filter(({ id }) => id !== item.id));
      report(`${nameOf(item)} deleted.`);
    } catch (failure) {
      report(null, messageOf(failure));
    }
    setBusy(false);
    setDeleting(null);
  }

  function move(item: AnyRecord, by: -1 | 1) {
    const group = items.filter((other) => groupOf(other) === groupOf(item));
    const from = group.findIndex(({ id }) => id === item.id);
    const to = from + by;
    if (to < 0 || to >= group.length) return;
    [group[from], group[to]] = [group[to], group[from]];

    let next = 0;
    const reordered = items.map((other) => (groupOf(other) === groupOf(item) ? group[next++] : other));
    setItems(() => reordered);
    report(`${nameOf(item)} moved to place ${to + 1} of ${group.length}.`);
    // Moving a row in the page can drop keyboard focus from its button.
    const button = `${by === -1 ? "up" : "down"}-${item.id}`;
    requestAnimationFrame(() => document.getElementById(button)?.focus());

    // One at a time, so quick taps are saved in the order they were made.
    const ids = group.map(({ id }) => id);
    orderSaves.current = orderSaves.current
      .then(() => client.reorder(resource, ids))
      .catch((failure: unknown) => {
        report(null, `The new order wasn't saved. ${messageOf(failure)}`);
        retry();
      });
  }

  const blockedDelete = deleting !== null && "itemCount" in deleting && deleting.itemCount > 0;

  return (
    <>
      <PageTitle title={title}>
        <Button variant="primary" onClick={() => setEditing("new")}>
          Add {noun}
        </Button>
      </PageTitle>

      {usesCategories && (
        <div className="mb-6 max-w-sm">
          <Field id="filter" label="Category">
            <select id="filter" className={INPUT_STYLE} value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">All categories</option>
              {categories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}

      <div className="grid gap-8 pb-24">
        {groups.map((group) => {
          const members = items.filter((item) => groupOf(item) === group.key);
          return (
            <section key={group.key} aria-label={group.title ?? title}>
              {group.title && <h2 className="mb-2 text-[1.75rem] leading-9">{group.title}</h2>}
              {members.length === 0 && <p>Nothing here yet.</p>}
              <ul className="glass divide-y divide-sand rounded-[2rem] px-3 empty:hidden md:px-5">
                {members.map((item, index) => {
                  const name = nameOf(item);
                  const info = detail(item);
                  return (
                    <li key={item.id} className="grid gap-3 py-4 md:flex md:items-center">
                      <div className="flex min-w-0 flex-1 gap-3">
                        <AdminPhoto photo={coverOf(item)} alt="" className={`cut size-20 shrink-0 [--cut:1.25rem] ${item.visible ? "" : "opacity-40"}`} />
                        <div className="min-w-0">
                          <h3 className="font-semibold break-words">{name}</h3>
                          {info && <p className="line-clamp-2">{info}</p>}
                          <div className="mt-1 flex flex-wrap gap-2">
                            {!item.visible && <Badge>Hidden</Badge>}
                            {item.isPlaceholder && <Badge>Sample</Badge>}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 md:gap-1.5">
                        <Button compact aria-label={`Edit ${name}`} onClick={() => setEditing(item)}>
                          Edit
                        </Button>
                        <Button compact aria-label={`${item.visible ? "Hide" : "Show"} ${name}`} onClick={() => void toggle(item)}>
                          {item.visible ? "Hide" : "Show"}
                        </Button>
                        <Button
                          id={`up-${item.id}`}
                          compact
                          className="aria-disabled:opacity-40"
                          aria-label={`Move ${name} up`}
                          aria-disabled={index === 0}
                          onClick={() => move(item, -1)}
                        >
                          ↑
                        </Button>
                        <Button
                          id={`down-${item.id}`}
                          compact
                          className="aria-disabled:opacity-40"
                          aria-label={`Move ${name} down`}
                          aria-disabled={index === members.length - 1}
                          onClick={() => move(item, 1)}
                        >
                          ↓
                        </Button>
                        <Button compact aria-label={`Delete ${name}`} onClick={() => setDeleting(item)}>
                          Delete
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {/* Fixed to the screen, because the row it is about can be far down the page. */}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-10 grid justify-items-center">
        <p role="status" className={message ? "glass-float pointer-events-auto rounded-[2rem] px-5 py-3" : ""}>
          {message}
        </p>
        {problem && (
          <div className="pointer-events-auto flex glass-float max-w-xl items-center gap-3 rounded-[2rem] p-2">
            <ErrorNote>{problem}</ErrorNote>
            <Button onClick={() => setProblem(null)}>OK</Button>
          </div>
        )}
      </div>

      {editing && (
        <RecordForm
          resource={resource}
          item={editing === "new" ? null : editing}
          categories={categories}
          categoryId={filter === "" ? null : Number(filter)}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}

      {deleting && !blockedDelete && (
        <Confirm
          title={`Delete ${nameOf(deleting)}?`}
          confirmLabel="Delete"
          cancelLabel="Keep it"
          busy={busy}
          onConfirm={() => void remove(deleting)}
          onCancel={() => setDeleting(null)}
        >
          <p>This can&apos;t be undone. To take it off the website for now, hide it instead.</p>
        </Confirm>
      )}
      {deleting && blockedDelete && (
        <Confirm title={`${nameOf(deleting)} is not empty`} cancelLabel="OK" onCancel={() => setDeleting(null)}>
          <p>It still has {detail(deleting)}. Move or delete them first, or hide the category instead.</p>
        </Confirm>
      )}
    </>
  );
}
