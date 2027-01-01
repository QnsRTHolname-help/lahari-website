import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";

// A new empty D1, migrated by the same command that deploys use.
export async function freshDatabase() {
  const dir = mkdtempSync(join(tmpdir(), "lahari-d1-"));
  execFileSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "d1", "migrations", "apply", "SITE_DB", "--local", "--persist-to", dir],
    { env: { ...process.env, CI: "1" }, stdio: "pipe" },
  );
  const proxy = await getPlatformProxy<CloudflareEnv>({ persist: { path: join(dir, "v3") } });
  return {
    db: proxy.env.SITE_DB,
    async dispose() {
      await proxy.dispose();
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
