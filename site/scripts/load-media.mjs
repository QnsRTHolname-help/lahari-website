// Puts media/photos into the R2 bucket: local by default, the real bucket with --remote.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { getPlatformProxy } from "wrangler";

const args = process.argv.slice(2);
if (args.some((arg) => arg !== "--remote")) throw new Error("The only option is --remote");

const files = readdirSync("site/media/photos").filter((name) => name.endsWith(".webp"));
if (args.length) {
  for (const file of files) {
    execFileSync(
      process.execPath,
      ["node_modules/wrangler/bin/wrangler.js", "r2", "object", "put", `lahari-site-media/photos/${file}`,
        "--file", `site/media/photos/${file}`, "--content-type", "image/webp", "--remote"],
      { stdio: "inherit" },
    );
  }
} else {
  // One process for all of them: starting wrangler once per photo takes minutes.
  const { env, dispose } = await getPlatformProxy();
  for (const file of files) {
    await env.SITE_MEDIA.put(`photos/${file}`, readFileSync(`site/media/photos/${file}`), { httpMetadata: { contentType: "image/webp" } });
  }
  await dispose();
}
console.log(`${files.length} photos loaded`);
