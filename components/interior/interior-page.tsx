import Link from "next/link";
import type { Category } from "../../lib/content";
import type { InteriorWork } from "../../lib/interior";
import type { PageContent } from "../../lib/page-content";
import { BudgetCalculator } from "./budget-calculator";
import { WorkGallery } from "./work-gallery";

type Props = {
  text: PageContent<"interior">;
  categories: Category[];
  current: Category | null; // null shows all works
  works: InteriorWork[];
  whatsappNumber: string | null;
};

export function InteriorPage({ text, categories, current, works, whatsappNumber }: Props) {
  const filters = [
    { href: "/interior", name: "All works", active: current === null },
    ...categories.map(({ slug, name }) => ({ href: `/interior/${slug}`, name, active: current?.slug === slug })),
  ];
  return (
    <>
      <h1>{current?.name ?? text.interior_page_title}</h1>
      <p>{text.interior_page_text}</p>

      <nav aria-label="Rooms">
        <ul className="flex gap-2 overflow-x-auto">
          {filters.map(({ href, name, active }) => (
            <li key={href} className="shrink-0">
              <Link href={href} scroll={false} aria-current={active ? "page" : undefined}
                className="flex min-h-12 items-center px-4 aria-[current=page]:font-bold aria-[current=page]:underline">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {works.length > 0 ? <WorkGallery works={works} /> : <p>{text.interior_empty_text}</p>}

      <BudgetCalculator text={text} areas={categories.map(({ slug, name }) => ({ slug, name }))} whatsappNumber={whatsappNumber} />
    </>
  );
}
