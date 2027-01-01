import { ButtonLink } from "../../site/components/button";
import { Container } from "../../site/components/container";
import { SiteShell } from "../../site/components/site-shell";
import { getSite } from "../../site/lib/site";

export default async function NotFound() {
  const { missingTitle, missingText } = await getSite();
  return (
    <SiteShell>
      <Container className="py-16 lg:py-24">
        <h1 className="text-display lg:text-display-wide">{missingTitle}</h1>
        <p className="mt-4 max-w-prose">{missingText}</p>
        <ButtonLink href="/" className="mt-8">
          Go to the home page
        </ButtonLink>
      </Container>
    </SiteShell>
  );
}
