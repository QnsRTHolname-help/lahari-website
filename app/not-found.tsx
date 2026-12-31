import { ButtonLink } from "../components/button";
import { Container } from "../components/container";
import { SiteShell } from "../components/site-shell";
import { getSite } from "../lib/site";

export default async function NotFound() {
  const { missingTitle, missingText } = await getSite();
  return (
    <SiteShell>
      <Container className="py-16 lg:py-24">
        <h1 className="font-display text-5xl leading-[1.05] lg:text-6xl">{missingTitle}</h1>
        <p className="mt-4 max-w-prose">{missingText}</p>
        <ButtonLink href="/" className="mt-8">
          Go to the home page
        </ButtonLink>
      </Container>
    </SiteShell>
  );
}
