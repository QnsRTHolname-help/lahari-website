import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { readSetting } from "../lib/settings";

// D1 is read on each request, never at build time.
export const dynamic = "force-dynamic";

async function getSiteName(): Promise<string> {
  const { env } = await getCloudflareContext({ async: true });
  const siteName = await readSetting(env.DB, "site_name");
  if (siteName === null) throw new Error("Missing setting: site_name");
  return siteName;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: await getSiteName() };
}

export default async function Home() {
  return (
    <main className="p-6">
      <h1 className="text-3xl font-semibold">{await getSiteName()}</h1>
    </main>
  );
}
