import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InteriorPage } from "../../../components/interior/interior-page";
import { loadInteriorPage } from "../../../lib/interior-page";
import { pageMetadata } from "../../../lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await loadInteriorPage(null);
  if (!content) notFound();
  const { text, works } = content;
  return pageMetadata({ title: text.interior_page_title, description: text.interior_page_text, path: "/interior", photo: works[0]?.photos[0] });
}

export default async function AllInteriorWorks() {
  const content = await loadInteriorPage(null);
  if (!content) notFound();
  return <InteriorPage {...content} />;
}
