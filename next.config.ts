import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Both off: stops `next dev` writing AGENTS.md into the repo.
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  headers: async () => [
    {
      // Stops another site from framing the admin panel and tricking a signed-in owner into a tap.
      source: "/admin/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Robots-Tag", value: "noindex" },
      ],
    },
  ],
};

export default nextConfig;

// Gives `next dev` the local D1 and R2 bindings from wrangler.jsonc.
initOpenNextCloudflareForDev();
