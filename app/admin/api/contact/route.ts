import { readJsonObject } from "../../../../lib/requests";
import { adminRoute, reply } from "../../../../lib/admin/route";
import { readContact, updateContact } from "../../../../lib/admin/store";

export const GET = adminRoute(async ({ db }) => reply({ contact: await readContact(db) }));

export const PATCH = adminRoute(async ({ request, db }) =>
  reply({ contact: await updateContact(db, await readJsonObject(request)) }),
);
