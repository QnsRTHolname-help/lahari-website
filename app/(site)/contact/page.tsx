import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";
import { buttonClass } from "../../../components/button";
import { ChatButton } from "../../../components/chat-button";
import { Container } from "../../../components/container";
import { Stagger } from "../../../components/stagger";
import { readContactDetails } from "../../../lib/contact-details";
import { readPageContent } from "../../../lib/page-content";
import { pageMetadata } from "../../../lib/seo";
import { listServices } from "../../../lib/services";
import { readSetting } from "../../../lib/settings";
import { getSite } from "../../../lib/site";
import { ContactForm } from "./contact-form";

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
  const [words, site, number, details, services] = await Promise.all([
    readContent(), getSite(),
    readSetting(env.DB, "whatsapp_number"), readContactDetails(env.DB), listServices(env.DB),
  ]);
  const { phone, address, mapUrl } = details;
  return (
    <Container className="grid-12 pt-8 lg:grid-rows-[auto_1fr] lg:pt-12">
      <Stagger onLoad className="col-span-full lg:col-span-5">
        <h1 className="text-display lg:text-display-wide">{words.contact_title}</h1>
        <p className="mt-5 text-lead text-cocoa">{words.contact_text}</p>
        <ChatButton href={site.chatHref} label={site.chatLabel} className="btn-large mt-8 w-full" />
        {phone ? (
          <a href={phone.href} className={buttonClass("secondary", "mt-4 w-full")}>Call {phone.label}</a>
        ) : (
          <button type="button" disabled className={buttonClass("secondary", "mt-4 w-full")}>Call: number coming soon</button>
        )}
      </Stagger>

      <section className="section col-span-full lg:col-span-5 lg:pt-16" aria-labelledby="visit">
        <Stagger>
          <h2 id="visit" className="text-heading">{words.contact_visit_title}</h2>
          <address className="mt-3 whitespace-pre-line not-italic">{address ?? "Address coming soon."}</address>
          <div className="mt-5 flex aspect-[4/3] items-center justify-center glass cut [--cut:2rem]">
            {address ? (
              <iframe
                title="Map of our address" loading="lazy" referrerPolicy="no-referrer" className="size-full"
                src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
              />
            ) : (
              <p className="text-cocoa">Map coming soon.</p>
            )}
          </div>
          {mapUrl && (
            <a
              href={mapUrl} target="_blank" rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-12 items-center font-semibold text-clay underline underline-offset-4"
            >
              Open in Google Maps
            </a>
          )}
        </Stagger>
      </section>

      <section
        className="section col-span-full lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:pt-4"
        aria-labelledby="write"
      >
        <h2 id="write" className="mb-5 text-heading">{words.contact_form_title}</h2>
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
    </Container>
  );
}
