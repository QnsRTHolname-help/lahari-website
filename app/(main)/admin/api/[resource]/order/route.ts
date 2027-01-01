import { RequestError, readJsonObject } from "../../../../../../site/lib/requests";
import { adminRoute, reply } from "../../../../../../site/lib/admin/route";
import { isResource, reorderItems } from "../../../../../../site/lib/admin/store";

export const PUT = adminRoute(async ({ request, params, db }) => {
  if (!isResource(params.resource)) throw new RequestError(404, "Not found.");
  await reorderItems(db, params.resource, (await readJsonObject(request)).ids);
  return reply({ ok: true });
});
