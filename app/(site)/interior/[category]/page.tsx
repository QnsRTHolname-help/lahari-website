import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InteriorPage } from "../../../../components/interior/interior-page";
import { loadInteriorPage } from "../../../../lib/interior-page";
import { pageMetadata } from "../../../../lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string }> };

async function load({ params }: Props) {
  const content = await loadInteriorPage((await params).category);
  if (!content?.current) notFound();
  return { ...content, current: content.current };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { text, current } = await load(props);
  return pageMetadata({
    title: `${current.name} interior work`, description: text.interior_page_text, path: `/interior/${current.slug}`, photo: current.photo,
  });
}

export default async function InteriorCategory(props: Props) {
  return <InteriorPage {...await load(props)} />;
}
