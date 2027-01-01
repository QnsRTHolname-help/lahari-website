import type { Metadata } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cache } from "react";
import { Container } from "../../../components/container";
import { readPageContent } from "../../../lib/page-content";
import { pageMetadata } from "../../../lib/seo";
import { listServices, serviceMessage } from "../../../lib/services";
import { readSetting } from "../../../lib/settings";
import { whatsappLink } from "../../../lib/whatsapp";
import { ServiceCards } from "./service-cards";

const readContent = cache(async () => {
  const { env } = await getCloudflareContext({ async: true });
  return readPageContent(env.DB, "services");
});

export async function generateMetadata(): Promise<Metadata> {
  const words = await readContent();
  return pageMetadata({
    title: words.services_title,
    description: words.services_search_text,
    path: "/services",
  });
}

export default async function ServicesPage() {
  const { env } = await getCloudflareContext({ async: true });
  const [words, services, number] = await Promise.all([
    readContent(), listServices(env.DB), readSetting(env.DB, "whatsapp_number"),
  ]);
  return (
    <Container className="pt-8 lg:pt-16">
      <h1 className="text-display lg:text-display-wide">{words.services_title}</h1>
      {services.length === 0 ? (
        <p className="mt-4 max-w-prose">{words.services_empty_text}</p>
      ) : (
        <>
          <p className="mt-5 mb-10 max-w-prose text-lead text-cocoa lg:mb-16">{words.services_text}</p>
          <ServiceCards
            buttonText={words.services_button}
            services={services.map((service) => ({
              ...service, enquiryLink: whatsappLink(number, serviceMessage(words.services_message, service.name)),
            }))}
          />
        </>
      )}
    </Container>
  );
}
