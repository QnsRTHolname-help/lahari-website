import { getCloudflareContext } from "@opennextjs/cloudflare";
import { photoKey } from "../../../../site/lib/photos";

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const key = photoKey((await params).file);
  if (key === null) return new Response("Not found", { status: 404 });

  const { env } = await getCloudflareContext({ async: true });
  const photo = await env.SITE_MEDIA.get(key);
  if (photo === null) return new Response("Not found", { status: 404 });

  const headers = { "Cache-Control": "public, max-age=86400", ETag: photo.httpEtag };
  if (request.headers.get("If-None-Match") === photo.httpEtag) {
    await photo.body.cancel();
    return new Response(null, { status: 304, headers });
  }
  return new Response(await photo.arrayBuffer(), { headers: { ...headers, "Content-Type": "image/webp" } });
}
