// Puts the starter photos into the R2 buckets: local by default, the real ones with --remote.
// Loads the home page's, then the rest of the site's with the same option.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

const args = process.argv.slice(2);
if (args.some((arg) => arg !== "--remote")) throw new Error("The only option is --remote");
const target = args.length ? "--remote" : "--local";

for (const file of readdirSync("media/photos").filter((name) => name.endsWith(".webp"))) {
  execFileSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "r2", "object", "put", `lahari-media/photos/${file}`,
      "--file", `media/photos/${file}`, "--content-type", "image/webp", target],
    { stdio: "inherit" },
  );
}

await import("../site/scripts/load-media.mjs");
