import type { Metadata } from "next";
import { cache } from "react";
import { Container } from "../../../components/container";
import { readPageContent } from "../../../lib/page-content";
import { pageMetadata } from "../../../lib/seo";
import { listServices, serviceMessage } from "../../../lib/services";
import { readSetting } from "../../../lib/settings";
import { whatsappLink } from "../../../lib/whatsapp";
import { ServiceCards } from "./service-cards";
import { database } from "../../../lib/database";

const readContent = cache(async () => readPageContent(await database(), "services"));

export async function generateMetadata(): Promise<Metadata> {
  const words = await readContent();
  return pageMetadata({
    title: words.services_title,
    description: words.services_search_text,
    path: "/services",
  });
}

export default async function ServicesPage() {
  const db = await database();
  const [words, services, number] = await Promise.all([
    readContent(), listServices(db), readSetting(db, "whatsapp_number"),
  ]);
  return (
    <Container className="pt-8 lg:pt-12">
      <h1 className="text-display lg:text-display-wide">{words.services_title}</h1>
      {services.length === 0 ? (
        <p className="mt-5 text-lead text-cocoa">{words.services_empty_text}</p>
      ) : (
        <>
          <p className="mt-5 mb-10 text-lead text-cocoa lg:mb-14">{words.services_text}</p>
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
