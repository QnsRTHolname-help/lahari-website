import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Planner } from "../../../../../site/components/interior/planner";
import { Works } from "../../../../../site/components/interior/works";
import { plannerPlaces, MOVED_ROOMS } from "../../../../../site/lib/interior";
import { loadInteriorPage } from "../../../../../site/lib/interior-page";
import { getSeoSite, pageMetadata } from "../../../../../site/lib/seo";
import "../../../../../site/components/interior/interior.css";

// /interior is every work; /interior/kitchen is one room. One route, so filtering never leaves the page.
type Props = { params: Promise<{ category?: string[] }> };

async function getPage({ params }: Props) {
  const { category = [] } = await params;
  const content = await loadInteriorPage();
  if (category.length === 0) return { ...content, room: null };
  const room = content.rooms.find(({ slug }) => slug === category[0]);
  if (category.length > 1) notFound();
  if (!room && Object.hasOwn(MOVED_ROOMS, category[0])) redirect(`/interior/${MOVED_ROOMS[category[0]]}`);
  if (!room) notFound();
  return { ...content, room };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { text, room, works } = await getPage(props);
  const shown = works.find((work) => !room || work.category === room.slug);
  return pageMetadata({
    title: room?.name ?? text.interior_page_title,
    description: text.interior_page_text,
    path: room ? `/interior/${room.slug}` : "/interior",
    photo: shown?.photos[0] ?? room?.photo,
  });
}

export default async function Interior(props: Props) {
  const { text, rooms, works, whatsappNumber } = await getPage(props);
  return (
    <div className="interior">
      <Works text={text} rooms={rooms} works={works} siteName={(await getSeoSite()).name} />
      <Planner text={text} places={plannerPlaces(text)} number={whatsappNumber} />
    </div>
  );
}
