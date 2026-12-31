import type { AdminFailure } from "../../../lib/admin/contract";
import { photoUrl } from "../../../lib/photos";
import { AdminError, type AdminClient } from "./admin-client";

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

export const apiClient: AdminClient = {
  list: async (resource) => (await call<{ items: never[] }>("GET", resource)).items,
  create: async (resource, input) => (await call<{ item: never }>("POST", resource, input)).item,
  update: async (resource, id, input) => (await call<{ item: never }>("PATCH", `${resource}/${id}`, input)).item,
  remove: async (resource, id) => void (await call("DELETE", `${resource}/${id}`)),
  reorder: async (resource, ids) => void (await call("PUT", `${resource}/order`, { ids })),
  contact: async () => (await call<{ contact: never }>("GET", "contact")).contact,
  saveContact: async (input) => (await call<{ contact: never }>("PATCH", "contact", input)).contact,
  content: () => call("GET", "content"),
  saveContent: (changes) => call("PATCH", "content", changes),
  stats: () => call("GET", "stats"),
  uploadPhoto: async (small, large) => {
    const form = new FormData();
    form.set("small", small, "small.webp");
    form.set("large", large, "large.webp");
    return (await call<{ photo: string }>("POST", "photos", form)).photo;
  },
  photoSrc: photoUrl,
};
