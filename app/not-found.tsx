import { Button } from "../components/button";

export default function NotFound() {
  return (
    <main className="page flex min-h-dvh flex-col items-start justify-center gap-6">
      <h1 className="font-display text-heading font-semibold">This page is not ready yet</h1>
      <Button href="/">Back to home</Button>
    </main>
  );
}
