import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Planner } from "../../../components/interior/planner";
import { Works } from "../../../components/interior/works";
import { serif } from "../../../components/serif";
import { SiteFooter } from "../../../components/site-footer";
import { SiteHeader } from "../../../components/site-header";
import { INTERIOR } from "../../../lib/interior-data";
import { readSettings } from "../../../lib/settings";
import "../../home.css";
import "../interior.css";

// D1 is read on each request, never at build time.
export const dynamic = "force-dynamic";

/** /interior is every work; /interior/kitchen is one room. */
type Props = { params: Promise<{ category?: string[] }> };

async function getPage({ params }: Props) {
  const { category = [] } = await params;
  const room = INTERIOR.categories.find((item) => item.slug === category[0]);
  if (category.length === 1 && Object.hasOwn(INTERIOR.moved, category[0])) redirect(`/interior/${INTERIOR.moved[category[0]]}`);
  if (category.length > 1 || (category.length === 1 && !room)) notFound();
  const { env } = await getCloudflareContext({ async: true });
  return { setting: await readSettings(env.DB), room };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { setting, room } = await getPage(props);
  return { title: `${room?.name ?? INTERIOR.title} · ${setting("site_name")}` };
}

export default async function Interior(props: Props) {
  const { setting } = await getPage(props);
  const siteName = setting("site_name");

  return (
    <div className={`interior ${serif.variable}`}>
      <SiteHeader siteName={siteName} />
      <main>
        <Works data={INTERIOR} siteName={siteName} />
        <Planner data={INTERIOR.planner} number={setting("whatsapp_number")} />
      </main>
      <SiteFooter siteName={siteName} tagline={setting("tagline")} />
    </div>
  );
}
