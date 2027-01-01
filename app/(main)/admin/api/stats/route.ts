import { adminRoute, reply } from "../../../../../site/lib/admin/route";
import { readStats } from "../../../../../site/lib/counts";

export const GET = adminRoute(async ({ db }) => reply(await readStats(db)));
