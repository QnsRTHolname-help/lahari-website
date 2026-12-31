import { RequestError } from "../requests";
import {
  checkContact, checkRecord, type AdminRecords, type AdminResource, type ContactDetails, type FieldErrors,
} from "./contract";

type Input = Record<string, unknown>;
type Resource = {
  table: string;
  columns: Record<string, string>; // input field -> column
  select: string;
  order: string;
  group: string; // new records go to the end of this group
  gallery?: { table: string; owner: string; hasCover: boolean };
};

const flags = (photo: string) => `t.visible, (t.is_placeholder = 1 OR ${photo}) AS isPlaceholder`;
const photoList = (table: string, owner: string, extra = "") =>
  `(SELECT json_group_array(photo ORDER BY sort_order, photo) FROM ${table} WHERE ${owner} = t.id ${extra})`;

// Table and column names come only from here, never from a request.
const RESOURCES: { [R in AdminResource]: Resource } = {
  categories: {
    table: "categories",
    columns: { kind: "kind", slug: "slug", name: "name", photo: "photo", visible: "visible" },
    select: `SELECT t.id, t.kind, t.slug, t.name, t.photo, ${flags("t.photo LIKE 'stock-%'")},
      (SELECT COUNT(*) FROM products WHERE category_id = t.id)
        + (SELECT COUNT(*) FROM projects WHERE category_id = t.id) AS itemCount FROM categories t`,
    order: "t.kind DESC, t.sort_order, t.id",
    group: "kind",
  },
  products: {
    table: "products",
    columns: {
      categoryId: "category_id", name: "name", tag: "tag", description: "description", price: "price", visible: "visible",
    },
    select: `SELECT t.id, t.category_id AS categoryId, t.name, t.tag, t.description, t.price, t.photo AS cover,
      ${photoList("product_photos", "product_id", "AND photo <> t.photo")} AS photos,
      ${flags("t.photo LIKE 'stock-%'")} FROM products t JOIN categories c ON c.id = t.category_id`,
    order: "c.sort_order, c.id, t.sort_order, t.id",
    group: "category_id",
    gallery: { table: "product_photos", owner: "product_id", hasCover: true },
  },
  works: {
    table: "projects",
    columns: { categoryId: "category_id", title: "title", description: "description", visible: "visible" },
    select: `SELECT t.id, t.category_id AS categoryId, t.title, t.description,
      ${photoList("project_photos", "project_id")} AS photos,
      ${flags("EXISTS (SELECT 1 FROM project_photos WHERE project_id = t.id AND photo LIKE 'stock-%')")}
      FROM projects t JOIN categories c ON c.id = t.category_id`,
    order: "c.sort_order, c.id, t.sort_order, t.id",
    group: "category_id",
    gallery: { table: "project_photos", owner: "project_id", hasCover: false },
  },
  services: {
    table: "services",
    columns: { name: "name", description: "description", photo: "photo", visible: "visible" },
    select: `SELECT t.id, t.name, t.description, t.photo, ${flags("t.photo LIKE 'stock-%'")} FROM services t`,
    order: "t.sort_order, t.id",
    group: "1",
  },
};

export function isResource(name: string): name is AdminResource {
  return Object.hasOwn(RESOURCES, name);
}

function toItem<R extends AdminResource>(row: Record<string, unknown>): AdminRecords[R] {
  const { cover, photos, visible, isPlaceholder, ...rest } = row;
  const list = typeof photos === "string" ? { photos: [...(cover ? [cover] : []), ...JSON.parse(photos)] } : {};
  return { ...rest, ...list, visible: visible === 1, isPlaceholder: isPlaceholder === 1 } as unknown as AdminRecords[R];
}

export async function listItems<R extends AdminResource>(db: D1Database, resource: R): Promise<AdminRecords[R][]> {
  const { select, order } = RESOURCES[resource];
  const { results } = await db.prepare(`${select} ORDER BY ${order}`).all<Record<string, unknown>>();
  return results.map((row) => toItem<R>(row));
}

async function findItem<R extends AdminResource>(db: D1Database, resource: R, id: number): Promise<AdminRecords[R]> {
  const row = await db.prepare(`${RESOURCES[resource].select} WHERE t.id = ?`).bind(id).first<Record<string, unknown>>();
  if (row === null) throw new RequestError(404, "This no longer exists. Refresh the page.");
  return toItem<R>(row);
}

const MARKED = "Check the marked fields.";

function refuseErrors(fields: FieldErrors): void {
  if (Object.keys(fields).length > 0) throw new RequestError(400, MARKED, fields);
}

// The value for each column, from input that has passed checkRecord.
function columnValues(resource: AdminResource, input: Input): Record<string, unknown> {
  const { columns, gallery } = RESOURCES[resource];
  const values: Record<string, unknown> = {};
  for (const [field, column] of Object.entries(columns)) {
    const value = input[field];
    values[column] = typeof value === "string" ? value.trim() : typeof value === "boolean" ? Number(value) : value;
  }
  if (gallery?.hasCover) values.photo = (input.photos as string[])[0];
  return values;
}

// Without an id, the photos go to the newest record: the one inserted just before in the same transaction.
function galleryInsert(db: D1Database, resource: AdminResource, input: Input, id?: number): D1PreparedStatement[] {
  const { table, gallery } = RESOURCES[resource];
  if (!gallery) return [];
  const photos = JSON.stringify((input.photos as string[]).slice(gallery.hasCover ? 1 : 0));
  const owner = id === undefined ? `(SELECT MAX(id) FROM ${table})` : "?2";
  return [
    db.prepare(
      `INSERT INTO ${gallery.table} (${gallery.owner}, photo, sort_order)
       SELECT ${owner}, value, key + 1 FROM json_each(?1)`,
    ).bind(photos, ...(id === undefined ? [] : [id])),
  ];
}

// Turns the database's own refusals into messages for the form.
function explain(error: unknown, resource: AdminResource): never {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("UNIQUE constraint failed")) {
    const [field, text] =
      resource === "categories" ? ["slug", "Another category already uses this address."] : ["tag", "Another product already uses this code."];
    throw new RequestError(409, MARKED, { [field]: text });
  }
  if (message.includes("FOREIGN KEY constraint failed")) {
    if (resource === "categories") {
      throw new RequestError(409, "This category still has items in it. Move or delete them first.");
    }
    throw new RequestError(400, MARKED, { categoryId: "Choose a category from the list." });
  }
  throw error;
}

export async function createItem<R extends AdminResource>(db: D1Database, resource: R, input: Input): Promise<AdminRecords[R]> {
  refuseErrors(checkRecord(resource, input));
  const { table, group } = RESOURCES[resource];
  const values = columnValues(resource, input);
  const names = Object.keys(values);
  const inGroup = group in values ? `WHERE ${group} = ?${names.indexOf(group) + 1}` : "";
  try {
    const [created] = await db.batch<{ id: number }>([
      db.prepare(
        `INSERT INTO ${table} (${names.join(", ")}, sort_order)
         VALUES (${names.map((_, i) => `?${i + 1}`).join(", ")}, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM ${table} ${inGroup}))
         RETURNING id`,
      ).bind(...Object.values(values)),
      ...galleryInsert(db, resource, input),
    ]);
    return await findItem(db, resource, created.results[0].id);
  } catch (error) {
    explain(error, resource);
  }
}

export async function updateItem<R extends AdminResource>(
  db: D1Database, resource: R, id: number, patch: Input,
): Promise<AdminRecords[R]> {
  const { table, columns, gallery } = RESOURCES[resource];
  const allowed = [...Object.keys(columns), ...(gallery ? ["photos"] : [])];
  const changes = Object.fromEntries(Object.entries(patch).filter(([field]) => allowed.includes(field)));
  if (Object.keys(changes).length === 0) throw new RequestError(400, "There is nothing to save.");

  const input: Input = { ...(await findItem(db, resource, id)), ...changes };
  refuseErrors(checkRecord(resource, input));
  const values = columnValues(resource, input);
  // Showing or hiding a sample leaves it a sample. Any other edit makes it the client's own.
  if (Object.keys(changes).some((field) => field !== "visible")) values.is_placeholder = 0;
  const names = Object.keys(values);
  try {
    await db.batch([
      db.prepare(`UPDATE ${table} SET ${names.map((name, i) => `${name} = ?${i + 1}`).join(", ")} WHERE id = ?${names.length + 1}`)
        .bind(...Object.values(values), id),
      ...(gallery && "photos" in changes
        ? [
            db.prepare(`DELETE FROM ${gallery.table} WHERE ${gallery.owner} = ?`).bind(id),
            ...galleryInsert(db, resource, input, id),
          ]
        : []),
    ]);
  } catch (error) {
    explain(error, resource);
  }
  return findItem(db, resource, id);
}

export async function deleteItem(db: D1Database, resource: AdminResource, id: number): Promise<void> {
  try {
    const { results } = await db.prepare(`DELETE FROM ${RESOURCES[resource].table} WHERE id = ? RETURNING id`).bind(id).all();
    if (results.length === 0) throw new RequestError(404, "This no longer exists. Refresh the page.");
  } catch (error) {
    explain(error, resource);
  }
}

export async function reorderItems(db: D1Database, resource: AdminResource, ids: unknown): Promise<void> {
  const valid =
    Array.isArray(ids) && ids.length > 0 && ids.length <= 1000 &&
    ids.every((id) => Number.isSafeInteger(id) && id > 0) && new Set(ids).size === ids.length;
  if (!valid) throw new RequestError(400, "This order could not be read.");

  const { table, group } = RESOURCES[resource];
  // Changes nothing unless the list is exactly one whole group.
  const { results } = await db
    .prepare(
      `WITH wanted AS (SELECT key, value AS id FROM json_each(?1))
       UPDATE ${table} SET sort_order = (SELECT key + 1 FROM wanted WHERE wanted.id = ${table}.id)
        WHERE id IN (SELECT id FROM wanted)
          AND (SELECT COUNT(DISTINCT ${group}) FROM ${table} WHERE id IN (SELECT id FROM wanted)) = 1
          AND (SELECT COUNT(*) FROM ${table} WHERE id IN (SELECT id FROM wanted)) = ?2
          AND (SELECT COUNT(*) FROM ${table}
                WHERE ${group} IN (SELECT ${group} FROM ${table} WHERE id IN (SELECT id FROM wanted))) = ?2
       RETURNING id`,
    )
    .bind(JSON.stringify(ids), ids.length)
    .all();
  if (results.length === 0) throw new RequestError(409, "The list has changed since you opened it. Refresh the page and try again.");
}

const CONTACT_KEYS: Record<keyof ContactDetails, string> = {
  siteName: "site_name",
  whatsappNumber: "whatsapp_number",
  phone: "phone_number",
  address: "address",
  mapUrl: "map_url",
};
const NOT_SET = "PLACEHOLDER";

export async function readContact(db: D1Database): Promise<ContactDetails> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const stored = new Map(results.map((row) => [row.key, row.value]));
  const entries = Object.entries(CONTACT_KEYS).map(([field, key]) => {
    const value = stored.get(key);
    return [field, value === undefined || value === NOT_SET ? null : value];
  });
  return Object.fromEntries(entries) as ContactDetails;
}

export async function updateContact(db: D1Database, patch: Input): Promise<ContactDetails> {
  const changes = Object.entries(patch)
    .filter(([field]) => Object.hasOwn(CONTACT_KEYS, field))
    .map(([field, value]): [string, unknown] => {
      const trimmed = typeof value === "string" ? value.trim() : value;
      return [field, trimmed === "" && field !== "siteName" ? null : trimmed];
    });
  if (changes.length === 0) throw new RequestError(400, "There is nothing to save.");
  refuseErrors(checkContact({ ...(await readContact(db)), ...Object.fromEntries(changes) }));
  await db.batch(
    changes.map(([field, value]) =>
      db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
        .bind(CONTACT_KEYS[field as keyof ContactDetails], value ?? NOT_SET),
    ),
  );
  return readContact(db);
}
