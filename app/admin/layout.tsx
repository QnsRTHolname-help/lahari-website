import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminNav } from "./_components/admin-nav";
import { SampleNotice } from "./_components/sample-notice";

export const metadata: Metadata = { title: "Lahari admin", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg:flex">
      <AdminNav />
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 lg:px-8">
        <SampleNotice />
        {children}
      </main>
    </div>
  );
}
