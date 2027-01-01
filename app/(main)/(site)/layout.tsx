import type { ReactNode } from "react";
import { JsonLd } from "../../../site/components/json-ld";
import { SiteShell } from "../../../site/components/site-shell";
import { readContactDetails } from "../../../site/lib/contact-details";
import { database } from "../../../site/lib/database";
import { businessJsonLd, getSeoSite } from "../../../site/lib/seo";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [site, details] = await Promise.all([getSeoSite(), database().then(readContactDetails)]);
  return (
    <>
      <SiteShell>{children}</SiteShell>
      <JsonLd data={businessJsonLd(site, details)} />
    </>
  );
}
