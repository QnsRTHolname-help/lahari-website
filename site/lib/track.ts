export type TrackEvent = "visit" | "page_view" | "product_view" | "add_to_cart" | "whatsapp_click";

// Adds one to a daily total. "item" is a page path or a product tag. Never throws, never blocks the page.
export function track(event: TrackEvent, item = ""): void {
  try {
    void fetch("/api/count", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, item }),
      keepalive: true, // still sent when the visitor leaves for WhatsApp
    }).catch(() => {});
  } catch {
    // Statistics must never break a page.
  }
}
