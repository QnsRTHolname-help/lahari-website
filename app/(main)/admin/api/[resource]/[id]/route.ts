import { RequestError, readJsonObject } from "../../../../../../site/lib/requests";
import { adminRoute, parseId, reply } from "../../../../../../site/lib/admin/route";
import { deleteItem, isResource, updateItem } from "../../../../../../site/lib/admin/store";

export const PATCH = adminRoute(async ({ request, params, db }) => {
  if (!isResource(params.resource)) throw new RequestError(404, "Not found.");
  return reply({ item: await updateItem(db, params.resource, parseId(params.id), await readJsonObject(request)) });
});

export const DELETE = adminRoute(async ({ params, db }) => {
  if (!isResource(params.resource)) throw new RequestError(404, "Not found.");
  await deleteItem(db, params.resource, parseId(params.id));
  return reply({ ok: true });
});
