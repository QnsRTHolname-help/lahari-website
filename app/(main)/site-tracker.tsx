"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "../../site/lib/track";

const isAdminPage = (path: string) => path === "/admin" || path.startsWith("/admin/");

// True once per browser session. The mark says only "counted"; it identifies nobody.
function isNewVisit(): boolean {
  try {
    if (sessionStorage.getItem("counted")) return false;
    sessionStorage.setItem("counted", "1");
    return true;
  } catch {
    return false; // storage is blocked
  }
}

// Counts visits, page views and taps on any link to WhatsApp. Admin pages are not counted.
export function SiteTracker() {
  const path = usePathname();

  useEffect(() => {
    if (isAdminPage(path)) return;
    if (isNewVisit()) track("visit");
    track("page_view", path);
  }, [path]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link?.hostname === "wa.me" && !isAdminPage(location.pathname)) track("whatsapp_click");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
