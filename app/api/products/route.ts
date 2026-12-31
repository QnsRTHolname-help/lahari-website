import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isOverLimit, tooManyRequests } from "../../../lib/requests";
import { listProductsById, parseIds } from "../../../lib/products";

// Current details of the products in a visitor's cart: /api/products?ids=1,2
export async function GET(request: Request): Promise<Response> {
  const ids = parseIds(new URL(request.url).searchParams.get("ids"));
  if (ids === null) return Response.json({ error: "ids must be a short list of product ids" }, { status: 400 });

  const { env } = await getCloudflareContext({ async: true });
  if (await isOverLimit(env.PUBLIC_LIMIT, request, "products")) return tooManyRequests();
  return Response.json(await listProductsById(env.DB, ids), { headers: { "Cache-Control": "no-store" } });
}
