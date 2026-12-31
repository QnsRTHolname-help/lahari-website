import { adminRoute, reply } from "../../../../lib/admin/route";
import { readStats } from "../../../../lib/counts";

export const GET = adminRoute(async ({ db }) => reply(await readStats(db)));
