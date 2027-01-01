import type { ReactNode } from "react";
import { JsonLd } from "../../components/json-ld";
import { SiteShell } from "../../components/site-shell";
import { readContactDetails } from "../../lib/contact-details";
import { database } from "../../lib/database";
import { businessJsonLd, getSeoSite } from "../../lib/seo";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [site, details] = await Promise.all([getSeoSite(), database().then(readContactDetails)]);
  return (
    <>
      <SiteShell>{children}</SiteShell>
      <JsonLd data={businessJsonLd(site, details)} />
    </>
  );
}
