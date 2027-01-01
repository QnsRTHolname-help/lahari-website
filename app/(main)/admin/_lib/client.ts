import type { AdminFailure, AdminInput, AdminRecords, AdminResource, AdminStats, ContactDetails, FieldErrors, SavedContent } from "../../../../site/lib/admin/contract";

// A failure with words fit to show the person, and the form fields it is about.
export class AdminError extends Error {
  constructor(message: string, readonly fields: FieldErrors = {}) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/admin/api/${path}`, {
      method,
      // A signed-out session redirects to another site's login page, which fetch cannot follow.
      redirect: "manual",
      ...(body instanceof FormData
        ? { body }
        : body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new AdminError("Couldn't connect. Check your internet and try again.");
  }
  if (response.type === "opaqueredirect" || response.status === 401) {
    throw new AdminError("You've been signed out. Refresh this page to sign in again.");
  }
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as Partial<AdminFailure> | null;
    throw new AdminError(failure?.error ?? "Something went wrong. Try again in a minute.", failure?.fields);
  }
  return (await response.json()) as T;
}

// The one place the screens get their data from.
export const client = {
  list: async <R extends AdminResource>(resource: R) => (await call<{ items: AdminRecords[R][] }>("GET", resource)).items,
  create: async <R extends AdminResource>(resource: R, input: AdminInput<R>) =>
    (await call<{ item: AdminRecords[R] }>("POST", resource, input)).item,
  update: async <R extends AdminResource>(resource: R, id: number, input: Partial<AdminInput<R>>) =>
    (await call<{ item: AdminRecords[R] }>("PATCH", `${resource}/${id}`, input)).item,
  remove: async (resource: AdminResource, id: number) => void (await call("DELETE", `${resource}/${id}`)),
  reorder: async (resource: AdminResource, ids: number[]) => void (await call("PUT", `${resource}/order`, { ids })),
  contact: async () => (await call<{ contact: ContactDetails }>("GET", "contact")).contact,
  saveContact: async (input: ContactDetails) => (await call<{ contact: ContactDetails }>("PATCH", "contact", input)).contact,
  content: () => call<SavedContent>("GET", "content"),
  saveContent: (changes: Record<string, string>) => call<SavedContent>("PATCH", "content", changes),
  stats: () => call<AdminStats>("GET", "stats"),
  uploadPhoto: async (small: Blob, large: Blob) => {
    const form = new FormData();
    form.set("small", small, "small.webp");
    form.set("large", large, "large.webp");
    return (await call<{ photo: string }>("POST", "photos", form)).photo;
  },
};
