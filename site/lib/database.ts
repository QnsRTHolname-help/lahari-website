import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function database(): Promise<D1Database> {
  return (await getCloudflareContext({ async: true })).env.SITE_DB;
}
