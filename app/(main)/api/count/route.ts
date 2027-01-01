import { getCloudflareContext } from "@opennextjs/cloudflare";
import { countEvent } from "../../../../site/lib/counts";
import { RequestError, isOverLimit, isSameOrigin, readJsonObject, tooManyRequests } from "../../../../site/lib/requests";

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i;

// Adds one to a daily total. Stores no address, device or visitor id.
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const { env } = await getCloudflareContext({ async: true });
  if (await isOverLimit(env.PUBLIC_LIMIT, request, "count")) return tooManyRequests();
  if (BOT.test(request.headers.get("User-Agent") ?? "")) return new Response(null, { status: 204 });
  try {
    const { event, item } = await readJsonObject(request, 1_000);
    const known = await countEvent(env.SITE_DB, event, item);
    return new Response(null, { status: known ? 204 : 400 });
  } catch (error) {
    if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
    throw error;
  }
}
