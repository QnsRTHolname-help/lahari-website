"use client";

import { useEffect } from "react";
import { track } from "../../lib/track";

// Counts one view of the product. Shows nothing.
export function ProductView({ tag }: { tag: string }) {
  useEffect(() => track("product_view", tag), [tag]);
  return null;
}
