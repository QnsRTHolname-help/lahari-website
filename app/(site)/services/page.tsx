import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { pageMetadata } from "../../../lib/seo";
import { listServices, serviceMessage } from "../../../lib/services";
import { readSetting } from "../../../lib/settings";
import { whatsappLink } from "../../../lib/whatsapp";
import { ServiceCards } from "./service-cards";

export const dynamic = "force-dynamic";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Services",
    description: "See what each of our services covers, and ask about it on WhatsApp.",
    path: "/services",
  });
}

export default async function ServicesPage() {
  const { env } = await getCloudflareContext({ async: true });
  const [services, number] = await Promise.all([listServices(env.DB), readSetting(env.DB, "whatsapp_number")]);
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-2 text-3xl font-semibold">Services</h1>
      {services.length === 0 ? (
        <p>Our services will be listed here soon.</p>
      ) : (
        <>
          <p className="mb-6">Tap a service to read more.</p>
          <ServiceCards
            services={services.map((service) => ({
              ...service, enquiryLink: whatsappLink(number, serviceMessage(service.name)),
            }))}
          />
        </>
      )}
    </main>
  );
}
