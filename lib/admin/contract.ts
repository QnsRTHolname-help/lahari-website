// What the admin screens and the admin API agree on: record shapes, routes and rules.
// Runs in the browser and on the server, so it must not import either's code.
import type { CategoryKind } from "../content";

// "photos" are keys such as stock-kitchen, main photo first. lib/photos.ts turns one into an address.
type Listed = { id: number; visible: boolean; isPlaceholder: boolean };

export type AdminCategory = Listed & {
  kind: CategoryKind;
  slug: string;
  name: string;
  photo: string;
  itemCount: number; // products or works inside, hidden ones too
};
export type AdminProduct = Listed & {
  categoryId: number;
  name: string;
  tag: string;
  description: string;
  price: number; // whole rupees
  photos: string[];
};
export type AdminWork = Listed & { categoryId: number; title: string; description: string; photos: string[] };
export type AdminService = Listed & { name: string; description: string; photo: string };

export type AdminRecords = {
  categories: AdminCategory;
  products: AdminProduct;
  works: AdminWork;
  services: AdminService;
};
export type AdminResource = keyof AdminRecords;

// What the browser sends to create a record. An edit sends any part of it.
export type AdminInput<R extends AdminResource> = Omit<AdminRecords[R], "id" | "isPlaceholder" | "itemCount">;

// null means not set yet. Phone numbers are the country code then the number, digits only.
export type ContactDetails = {
  siteName: string;
  whatsappNumber: string | null;
  phone: string | null;
  address: string | null;
  mapUrl: string | null;
};

// The words and photos listed in lib/page-content.ts, by key.
export type SavedContent = {
  values: Record<string, string>;
  samples: string[]; // keys whose words or photo nobody has replaced yet
};

export type StatTotals = { visits: number; pageViews: number; addToCart: number; whatsappClicks: number };
export type AdminStats = {
  today: StatTotals;
  last7: StatTotals;
  last30: StatTotals;
  days: ({ day: string } & StatTotals)[]; // YYYY-MM-DD
  pages: { path: string; views: number }[];
  products: { id: number; name: string; tag: string; views: number }[];
};

/*
 * Routes, all under /admin/api and all behind the login check:
 *   GET    /{resource}         every record, hidden ones too, in display order -> { items }
 *   POST   /{resource}         AdminInput -> 201 { item }
 *   PATCH  /{resource}/{id}    part of AdminInput -> { item }
 *   DELETE /{resource}/{id}    -> { ok: true }; 409 for a category that is not empty
 *   PUT    /{resource}/order   { ids } -> { ok: true }. The ids of one kind's categories, one
 *                              category's products or works, or all services
 *   GET, PATCH /contact        -> { contact }
 *   GET, PATCH /content        any part of values -> SavedContent
 *   GET    /stats              -> AdminStats
 *   POST   /photos             form data "small" (800 px WebP) and "large" (1600 px WebP) -> 201 { photo }
 * Any failure: { error, fields? } with 400, 401, 403, 404, 409, 413, 415 or 429.
 */
export type FieldErrors = Record<string, string>;
export type AdminFailure = { error: string; fields?: FieldErrors };

export const MAX_PHOTOS = 10;
export const MAX_PRICE = 10_00_00_000;
const PHOTO = /^[a-z0-9-]{1,100}$/;
const TAG = /^[A-Z]{2,10}-\d{3}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PHONE = /^[1-9]\d{9,14}$/;

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

function checkText(value: unknown, label: string, max: number): string | null {
  if (text(value) === "") return `Enter ${label}.`;
  return text(value).length > max ? `Keep this under ${max} characters.` : null;
}

function checkPhotos(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) return "Add at least one photo.";
  if (value.length > MAX_PHOTOS) return `Use at most ${MAX_PHOTOS} photos.`;
  return value.every((key) => typeof key === "string" && PHOTO.test(key)) && new Set(value).size === value.length
    ? null
    : "One of the photos can't be used. Remove it and add it again.";
}

const checkCategory = (value: unknown) =>
  Number.isSafeInteger(value) && (value as number) > 0 ? null : "Choose a category.";

type Rules = { [R in AdminResource]: (input: Record<string, unknown>) => Record<string, string | null> };

const rules: Rules = {
  categories: (input) => ({
    kind: input.kind === "interior" || input.kind === "furniture" ? null : "Choose interior or furniture.",
    name: checkText(input.name, "a name", 60),
    slug:
      typeof input.slug !== "string" || !SLUG.test(input.slug) || input.slug.length > 60
        ? "Use small letters, numbers and hyphens only, such as dining-tables."
        : input.kind === "furniture" && input.slug === "products"
          ? "This address is already used by the All Products page."
          : null,
    photo: checkPhotos(input.photo ? [input.photo] : []),
  }),
  products: (input) => ({
    name: checkText(input.name, "a name", 100),
    tag: typeof input.tag === "string" && TAG.test(input.tag) ? null : "Use capital letters, a hyphen and three digits, such as SOFA-012.",
    categoryId: checkCategory(input.categoryId),
    price:
      Number.isSafeInteger(input.price) && (input.price as number) > 0 && (input.price as number) <= MAX_PRICE
        ? null
        : "Enter a price in whole rupees, from 1 to 10 crore.",
    description: checkText(input.description, "a description", 1000),
    photos: checkPhotos(input.photos),
  }),
  works: (input) => ({
    title: checkText(input.title, "a title", 100),
    categoryId: checkCategory(input.categoryId),
    description: checkText(input.description, "a description", 1000),
    photos: checkPhotos(input.photos),
  }),
  services: (input) => ({
    name: checkText(input.name, "a name", 100),
    description: checkText(input.description, "a description", 1000),
    photo: checkPhotos(input.photo ? [input.photo] : []),
  }),
};

function onlyErrors(checks: Record<string, string | null>): FieldErrors {
  return Object.fromEntries(Object.entries(checks).filter((entry): entry is [string, string] => entry[1] !== null));
}

// An empty result means the input is good. Uniqueness and "does this id exist" are the server's to check.
export function checkRecord(resource: AdminResource, input: Record<string, unknown>): FieldErrors {
  return onlyErrors({
    ...rules[resource](input),
    visible: typeof input.visible === "boolean" ? null : "Choose shown or hidden.",
  });
}

function isHttps(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function checkContact(input: Record<string, unknown>): FieldErrors {
  const phone = (value: unknown) =>
    value === null || (typeof value === "string" && PHONE.test(value))
      ? null
      : "Enter the country code and number, digits only, such as 91 then the 10-digit number.";
  const { address, mapUrl } = input;
  return onlyErrors({
    siteName: checkText(input.siteName, "the business name", 100),
    whatsappNumber: phone(input.whatsappNumber),
    phone: phone(input.phone),
    address: address === null || (typeof address === "string" && address.length <= 500) ? null : "Keep this under 500 characters.",
    mapUrl:
      mapUrl === null || (typeof mapUrl === "string" && mapUrl.length <= 2000 && isHttps(mapUrl))
        ? null
        : "Paste the full map link, starting with https://",
  });
}
