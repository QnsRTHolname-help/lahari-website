import type { AdminCategory, AdminRecords, AdminResource } from "../../../../site/lib/admin/contract";
import { formatRupees } from "../../../../site/lib/money";

export type AnyRecord = AdminRecords[AdminResource];
export type FieldConfig = {
  name: string;
  label: string;
  type: "text" | "long" | "tag" | "slug" | "price" | "category" | "kind" | "photo" | "photos";
  hint?: string;
};
type Group = { key: string; title: string | null; categoryId?: number };
type Config = {
  title: string;
  noun: string;
  usesCategories?: AdminCategory["kind"];
  fields: FieldConfig[];
  detail: (item: AnyRecord) => string | null;
};

const name: FieldConfig = { name: "name", label: "Name", type: "text" };
const description: FieldConfig = { name: "description", label: "Description", type: "long" };
const category: FieldConfig = { name: "categoryId", label: "Category", type: "category" };
const photo: FieldConfig = { name: "photo", label: "Photo", type: "photo" };
const photos: FieldConfig = { name: "photos", label: "Photos", type: "photos", hint: "The first photo is the main one." };

export const RECORDS: Record<AdminResource, Config> = {
  products: {
    title: "Products",
    noun: "product",
    usesCategories: "furniture",
    fields: [
      photos,
      name,
      { name: "tag", label: "Product code", type: "tag", hint: "Different for every product, such as SOFA-012." },
      category,
      { name: "price", label: "Price in rupees", type: "price" },
      description,
    ],
    detail: (item) => ("price" in item ? `${item.tag}, ${formatRupees(item.price)}` : null),
  },
  categories: {
    title: "Categories",
    noun: "category",
    fields: [
      photo,
      { name: "kind", label: "Part of the website", type: "kind" },
      name,
      { name: "slug", label: "Web address ending", type: "slug", hint: "Changing this breaks links people have already shared." },
    ],
    detail: (item) => {
      if (!("itemCount" in item)) return null;
      const noun = item.kind === "interior" ? "work" : "product";
      return `${item.itemCount} ${noun}${item.itemCount === 1 ? "" : "s"}`;
    },
  },
  works: {
    title: "Interior works",
    noun: "interior work",
    usesCategories: "interior",
    fields: [photos, { name: "title", label: "Title", type: "text" }, category, description],
    detail: () => null,
  },
  services: {
    title: "Services",
    noun: "service",
    fields: [photo, name, description],
    detail: (item) => ("description" in item ? item.description : null),
  },
};

export const nameOf = (item: AnyRecord): string => ("title" in item ? item.title : item.name);
export const coverOf = (item: AnyRecord): string => ("photos" in item ? item.photos[0] : item.photo);

// Records are ordered within a group, matching how the website lists them.
export function groupsFor(resource: AdminResource, categories: AdminCategory[]): Group[] {
  if (resource === "categories") {
    return [
      { key: "furniture", title: "Furniture" },
      { key: "interior", title: "Interior" },
    ];
  }
  if (resource === "services") return [{ key: "all", title: null }];
  return categories.map((entry) => ({ key: String(entry.id), title: entry.name, categoryId: entry.id }));
}

export function groupOf(item: AnyRecord): string {
  if ("categoryId" in item) return String(item.categoryId);
  return "kind" in item ? item.kind : "all";
}
