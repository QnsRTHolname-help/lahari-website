import { getCloudflareContext } from "@opennextjs/cloudflare";
import { RequestError, isSameOrigin } from "../requests";
import { isAdmin } from "./auth";
import type { AdminFailure } from "./contract";

type Params = Record<string, string>;
type AdminCall = { request: Request; params: Params; db: D1Database; media: R2Bucket };

const NO_STORE = { "Cache-Control": "no-store" };

export function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

const failure = (status: number, body: AdminFailure) => reply(body, status);

// Every admin API handler is made here, so the login is checked before anything is read or changed.
export function adminRoute(handler: (call: AdminCall) => Promise<Response>) {
  return async (request: Request, context: { params: Promise<Params> }): Promise<Response> => {
    if (!(await isAdmin(request.headers))) return failure(401, { error: "Sign in again to continue." });
    if (request.method !== "GET" && request.method !== "HEAD" && !isSameOrigin(request)) {
      return failure(403, { error: "This request came from another website." });
    }
    try {
      const { env } = await getCloudflareContext({ async: true });
      return await handler({ request, params: await context.params, db: env.SITE_DB, media: env.SITE_MEDIA });
    } catch (error) {
      if (error instanceof RequestError) return failure(error.status, { error: error.message, fields: error.fields });
      console.error("Admin request failed:", error);
      return failure(500, { error: "Something went wrong. Try again." });
    }
  };
}

export function parseId(text: string): number {
  if (!/^[1-9]\d{0,14}$/.test(text)) throw new RequestError(404, "This no longer exists. Refresh the page.");
  return Number(text);
}
