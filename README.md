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
| `npm run check` | Typecheck, lint, unit tests and e2e (e2e first loads the photos into local R2, about a minute) |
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

1. Sign in and create the database and bucket (R2 must first be enabled in the Cloudflare dashboard):

   ```sh
   npx wrangler login
   npx wrangler d1 create lahari-db
   npx wrangler r2 bucket create lahari-media
   ```

   If wrangler offers to add the binding to the config, answer no; it is already there.

2. In `wrangler.jsonc`, replace the placeholder `database_id` (all zeros) with the id printed by `d1 create`.

3. Optional first deploy from your computer: `npm run deploy`. It prints the workers.dev address.

## Deploy on every push to main

1. Push `main` to GitHub. Do this after committing the real `database_id`.

2. In the Cloudflare dashboard: **Workers & Pages** > **Create** > **Import a repository**, and pick that repository. Then set:

   | Setting | Value |
   |---|---|
   | Project name | `lahari-website` (must match `name` in `wrangler.jsonc`) |
   | Production branch | `main` |
   | Build command | `npm run build:worker` |
   | Deploy command | `npm run db:migrate:remote && npx opennextjs-cloudflare deploy` |
   | Builds for non-production branches | Off |

3. The deploy command changes the database, so the build's API token needs **D1: Edit**. Check it under the Worker's **Settings** > **Build** > **API token**, and add the permission if it is missing.
