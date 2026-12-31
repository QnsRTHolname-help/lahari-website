# Lahari Furnitures and Interior

Next.js 16 on Cloudflare Workers (`@opennextjs/cloudflare`), with D1 and R2. The plan is in `docs/plan.md`.

## Local development

```sh
npm install
npx playwright install chromium
npm run db:migrate      # create the local D1 tables
npm run media:load      # copy the starter photos into local R2
npm run dev             # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run check` | Typecheck, lint, unit tests and e2e |
| `npm run preview` | Migrate, build and serve in the Workers runtime on port 8787 |
| `npm run deploy` | Build, migrate the remote D1 and deploy |

OpenNext warns that Windows is not fully supported. Production builds run on Linux at Cloudflare.

## Starter content

The migrations fill an empty database with invented content, all marked as placeholder. Photos are in `media/photos`, and `media/photos.json` records the source, author and licence of each.

| Command | What it does |
|---|---|
| `npm run placeholders` | List the rows still using starter content (add `-- --remote` for the live database) |
| `npm run media:load -- --remote` | Copy the starter photos into the live R2 bucket, once, after the bucket exists |

A row stays listed while it is flagged `is_placeholder` or uses a `stock-` photo. The launch check needs an empty list.

## One-time Cloudflare setup

Everything here is done in the [Cloudflare dashboard](https://dash.cloudflare.com). No ids need copying into the code: wrangler finds the database and bucket by name.

1. **Database:** under **Storage & databases** > **D1**, create a database named exactly `lahari-db`.

2. **Bucket:** enable **R2**, then create a bucket named exactly `lahari-media`.

3. **Site:** under **Workers & Pages** > **Create** > **Import a repository**, pick this repository. Then set:

   | Setting | Value |
   |---|---|
   | Project name | `lahari-website` (must match `name` in `wrangler.jsonc`) |
   | Production branch | `main` |
   | Build command | `npm run build:worker` |
   | Deploy command | `npm run db:migrate:remote && npx opennextjs-cloudflare deploy` |
   | Builds for non-production branches | Off |

4. **Permission:** the deploy command changes the database, but the build token Cloudflare creates does not include D1. Find the token's name under the Worker's **Settings** > **Build** > **API token**, add **Account** > **D1** > **Edit** to it under **My Profile** > **API Tokens**, then retry the build. Until this is done, the deploy step fails.

After that, every push to `main` deploys.

To deploy from a computer instead, run `npx wrangler login`, then `npm run deploy`.

## Vercel does not work for this site

The pages read Cloudflare D1, which Vercel does not have. A Vercel build passes, but the page has no database to read and returns a server error.
