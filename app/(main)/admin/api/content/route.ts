import { readJsonObject } from "../../../../../site/lib/requests";
import { readAllPageContent, updatePageContent } from "../../../../../site/lib/admin/page-content";
import { adminRoute, reply } from "../../../../../site/lib/admin/route";

const MAX_BYTES = 200_000; // room for every field at once, in any script

export const GET = adminRoute(async ({ db }) => reply(await readAllPageContent(db)));

export const PATCH = adminRoute(async ({ request, db }) =>
  reply(await updatePageContent(db, await readJsonObject(request, MAX_BYTES))),
);
