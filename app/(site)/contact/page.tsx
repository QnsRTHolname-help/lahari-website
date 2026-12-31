import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { readContactDetails } from "../../../lib/contact-details";
import { pageMetadata } from "../../../lib/seo";
import { listServices } from "../../../lib/services";
import { readSetting } from "../../../lib/settings";
import { whatsappLink } from "../../../lib/whatsapp";
import { ContactForm } from "./contact-form";

export const dynamic = "force-dynamic";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Contact",
    description: "Chat with us on WhatsApp, or answer four short questions and send them as one message.",
    path: "/contact",
  });
}

export default async function ContactPage() {
  const { env } = await getCloudflareContext({ async: true });
  const [number, details, services] = await Promise.all([
    readSetting(env.DB, "whatsapp_number"), readContactDetails(env.DB), listServices(env.DB),
  ]);
  const { phone, address, mapUrl } = details;
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-3xl font-semibold">Contact</h1>

      <a
        href={whatsappLink(number, "Hi, I have a question.")} target="_blank" rel="noopener noreferrer"
        className="flex min-h-16 items-center justify-center rounded-lg bg-ink px-4 text-xl font-semibold text-cream"
      >
        Chat on WhatsApp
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
        <h2 id="visit" className="mb-3 text-2xl font-semibold">Visit us</h2>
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
        <h2 id="write" className="mb-3 text-2xl font-semibold">Send us your details</h2>
        <ContactForm number={number} interests={[...services.map((service) => service.name), "Something else"]} />
      </section>
    </main>
  );
}
