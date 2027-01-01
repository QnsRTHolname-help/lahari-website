import { readJsonObject } from "../../../../../site/lib/requests";
import { adminRoute, reply } from "../../../../../site/lib/admin/route";
import { readContact, updateContact } from "../../../../../site/lib/admin/store";

export const GET = adminRoute(async ({ db }) => reply({ contact: await readContact(db) }));

export const PATCH = adminRoute(async ({ request, db }) =>
  reply({ contact: await updateContact(db, await readJsonObject(request)) }),
);
