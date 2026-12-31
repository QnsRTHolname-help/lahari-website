// Stands in for the admin API: same rules and errors, but kept in this browser tab only.
import { checkContact, checkRecord, type AdminRecords, type AdminResource, type FieldErrors } from "../../../lib/admin/contract";
import { photoUrl } from "../../../lib/photos";
import { AdminError, type AdminClient } from "./admin-client";
import { sampleContact, sampleRecords, sampleStats } from "./sample-data";

const photosOf = (item: AdminRecords[AdminResource]): string[] => ("photos" in item ? item.photos : [item.photo]);

export function createSampleClient(): AdminClient {
  // One loose view of the lists, because each call works on whichever list it is given.
  type AnyRecord = AdminRecords[AdminResource];
  const records = sampleRecords() as Record<AdminResource, AnyRecord[]>;
  let contact = sampleContact;
  let nextId = 1000;
  const uploads = new Map<string, { 800: string; 1600: string }>();

  const itemsIn = (categoryId: number) =>
    [...records.products, ...records.works].filter((item) => "categoryId" in item && item.categoryId === categoryId).length;

  const show = <R extends AdminResource>(item: AnyRecord): AdminRecords[R] =>
    structuredClone("itemCount" in item ? { ...item, itemCount: itemsIn(item.id) } : item) as AdminRecords[R];

  const find = (resource: AdminResource, id: number): AnyRecord => {
    const item = records[resource].find((candidate) => candidate.id === id);
    if (!item) throw new AdminError("This was already deleted. Refresh the page.");
    return item;
  };

  const check = (resource: AdminResource, input: AnyRecord): void => {
    const fields: FieldErrors = checkRecord(resource, input);
    const others = records[resource].filter((item) => item.id !== input.id);
    if ("tag" in input && others.some((item) => "tag" in item && item.tag === input.tag)) {
      fields.tag = "Another product already uses this code.";
    }
    if ("slug" in input && others.some((item) => "slug" in item && item.slug === input.slug && item.kind === input.kind)) {
      fields.slug = "Another category already uses this address.";
    }
    if (Object.keys(fields).length > 0) throw new AdminError("Some details need fixing.", fields);
  };

  return {
    isSample: true,
    async list(resource) {
      return records[resource].map((item) => show(item));
    },
    async create(resource, input) {
      const extra = resource === "categories" ? { itemCount: 0 } : {};
      const item = { ...input, ...extra, id: nextId, isPlaceholder: false } as unknown as AnyRecord;
      check(resource, item);
      nextId += 1;
      records[resource] = [...records[resource], item];
      return show(item);
    },
    async update(resource, id, input) {
      const item = { ...find(resource, id), ...input } as AnyRecord;
      // As on the server: editing a record makes it the client's own, unless it still has a starter photo.
      if (Object.keys(input).some((key) => key !== "visible")) {
        item.isPlaceholder = photosOf(item).some((photo) => photo.startsWith("stock-"));
      }
      check(resource, item);
      records[resource] = records[resource].map((candidate) => (candidate.id === id ? item : candidate));
      return show(item);
    },
    async remove(resource, id) {
      find(resource, id);
      if (resource === "categories" && itemsIn(id) > 0) {
        throw new AdminError("This category is not empty. Move or delete what's inside it first.");
      }
      records[resource] = records[resource].filter((item) => item.id !== id);
    },
    async reorder(resource, ids) {
      // The ids take the places they already hold between them, so other groups don't move.
      const queue = ids.map((id) => find(resource, id));
      records[resource] = records[resource].map((item) => (ids.includes(item.id) ? queue.shift()! : item));
    },
    async contact() {
      return contact;
    },
    async saveContact(input) {
      const fields = checkContact(input);
      if (Object.keys(fields).length > 0) throw new AdminError("Some details need fixing.", fields);
      contact = { ...input };
      return contact;
    },
    async stats() {
      return sampleStats();
    },
    async uploadPhoto(small, large) {
      const photo = `upload-${crypto.randomUUID()}`;
      uploads.set(photo, { 800: URL.createObjectURL(small), 1600: URL.createObjectURL(large) });
      return photo;
    },
    photoSrc(photo, width) {
      return uploads.get(photo)?.[width] ?? photoUrl(photo, width);
    },
  };
}

export const sampleClient = createSampleClient();
