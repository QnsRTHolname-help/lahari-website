import { RequestError, readJsonObject } from "../../../../../site/lib/requests";
import { adminRoute, reply } from "../../../../../site/lib/admin/route";
import { createItem, isResource, listItems } from "../../../../../site/lib/admin/store";

export const GET = adminRoute(async ({ params, db }) => {
  if (!isResource(params.resource)) throw new RequestError(404, "Not found.");
  return reply({ items: await listItems(db, params.resource) });
});

export const POST = adminRoute(async ({ request, params, db }) => {
  if (!isResource(params.resource)) throw new RequestError(404, "Not found.");
  return reply({ item: await createItem(db, params.resource, await readJsonObject(request)) }, 201);
});
