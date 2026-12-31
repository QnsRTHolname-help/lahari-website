"use client";

import { client } from "../_lib/client";

export function SampleNotice() {
  if (!client.isSample) return null;
  return (
    <p className="mb-6 rounded-lg border-2 border-dashed border-ink/50 p-3">
      <strong>Sample data.</strong> Try anything you like: changes don&apos;t reach the website and are undone when you refresh this
      page.
    </p>
  );
}
