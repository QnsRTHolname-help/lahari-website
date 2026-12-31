import { ButtonLink } from "../components/button";
import { Container } from "../components/container";
import { SiteShell } from "../components/site-shell";

export default function NotFound() {
  return (
    <SiteShell>
      <Container className="py-16 lg:py-24">
        <h1 className="text-4xl font-semibold leading-[1.05] lg:text-5xl">This page isn’t here</h1>
        <p className="mt-4 max-w-prose">The address may be wrong, or the page is not ready yet.</p>
        <ButtonLink href="/" className="mt-8">
          Go to the home page
        </ButtonLink>
      </Container>
    </SiteShell>
  );
}
