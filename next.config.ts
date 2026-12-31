import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Both off: stops `next dev` writing AGENTS.md into the repo.
const nextConfig: NextConfig = { agentRules: false, experimental: { agentUpgrade: false } };

export default nextConfig;

// Gives `next dev` the local D1 and R2 bindings from wrangler.jsonc.
initOpenNextCloudflareForDev();
