import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";
import { readContactDetails } from "../../../lib/contact-details";
import { readPageContent } from "../../../lib/page-content";
import { pageMetadata } from "../../../lib/seo";
import { listServices } from "../../../lib/services";
import { readSetting } from "../../../lib/settings";
import { whatsappLink } from "../../../lib/whatsapp";
import { ContactForm } from "./contact-form";

export const dynamic = "force-dynamic";

const readContent = cache(async () => {
  const { env } = await getCloudflareContext({ async: true });
  return readPageContent(env.DB, "contact");
});

export async function generateMetadata(): Promise<Metadata> {
  const words = await readContent();
  return pageMetadata({
    title: words.contact_title,
    description: words.contact_search_text,
    path: "/contact",
  });
}

export default async function ContactPage() {
  const { env } = await getCloudflareContext({ async: true });
  const [words, shared, number, details, services] = await Promise.all([
    readContent(), readPageContent(env.DB, "shared"),
    readSetting(env.DB, "whatsapp_number"), readContactDetails(env.DB), listServices(env.DB),
  ]);
  const { phone, address, mapUrl } = details;
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-3xl font-semibold">{words.contact_title}</h1>

      <a
        href={whatsappLink(number, shared.chat_message)} target="_blank" rel="noopener noreferrer"
        className="flex min-h-16 items-center justify-center rounded-lg bg-ink px-4 text-xl font-semibold text-cream"
      >
        {shared.chat_button}
      </a>
      {phone ? (
        <a href={phone.href} className="mt-3 flex min-h-12 items-center justify-center rounded-lg border border-ink px-4">
          Call {phone.label}
        </a>
      ) : (
        <button type="button" disabled className="mt-3 min-h-12 w-full rounded-lg border border-dashed border-ink/60 px-4">
          Call: number coming soon
        </button>
      )}

      <section className="mt-10" aria-labelledby="visit">
        <h2 id="visit" className="mb-3 text-2xl font-semibold">{words.contact_visit_title}</h2>
        <address className="whitespace-pre-line not-italic">{address ?? "Address coming soon."}</address>
        <div className="mt-4 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-ink/20">
          {address ? (
            <iframe
              title="Map of our address" loading="lazy" referrerPolicy="no-referrer" className="size-full"
              src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
            />
          ) : (
            <p>Map coming soon.</p>
          )}
        </div>
        {mapUrl && (
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-12 items-center underline">
            Open in Google Maps
          </a>
        )}
      </section>

      <section className="mt-10" aria-labelledby="write">
        <h2 id="write" className="mb-3 text-2xl font-semibold">{words.contact_form_title}</h2>
        <ContactForm
          number={number}
          interests={[...new Set([...services.map((service) => service.name), words.contact_other_interest])]}
          opening={words.contact_message}
          questions={{
            name: words.contact_name_question,
            phone: words.contact_phone_question,
            interest: words.contact_interest_question,
            message: words.contact_message_question,
          }}
        />
      </section>
    </main>
  );
}
