import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdmin } from "../../../site/lib/admin/auth";
import { AdminNav } from "./_components/admin-nav";

export const metadata: Metadata = { title: "Lahari admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Every page checks too. Here it keeps the menu out of the "not found" page.
  await requireAdmin();
  return (
    <div className="leading-7 lg:flex">
      <AdminNav />
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 lg:px-8">{children}</main>
    </div>
  );
}
