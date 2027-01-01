import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isPhotoFile } from "../../../../lib/photos";

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!isPhotoFile(file)) return new Response("Not found", { status: 404 });

  const { env } = await getCloudflareContext({ async: true });
  const object = await env.MEDIA.get(`photos/${file}`);
  if (object === null) return new Response("Not found", { status: 404 });

  // A day, not forever: a replaced photo may reuse its name.
  const headers = {
    "Cache-Control": "public, max-age=86400",
    "Content-Type": "image/webp",
    ETag: object.httpEtag,
    "X-Content-Type-Options": "nosniff",
  };
  if (request.headers.get("if-none-match") === object.httpEtag) {
    await object.body.cancel();
    return new Response(null, { status: 304, headers });
  }
  return new Response(object.body, { headers });
}
