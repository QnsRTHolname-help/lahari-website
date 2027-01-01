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

The migrations fill an empty database with invented content, all marked as placeholder. The home page's photos are in `media/photos` and the rest of the site's in `site/media/photos`. The `photos.json` beside each folder records the source, author and licence of each.

| Command | What it does |
|---|---|
| `npm run placeholders` | List the home page's rows still using starter content (add `-- --remote` for the live database) |
| `npm run placeholders:site` | The same for the rest of the site |
| `npm run media:load -- --remote` | Copy the starter photos into both live R2 buckets, once, after the buckets exist |

A row stays listed while it is flagged `is_placeholder` or uses a `stock-` photo. The launch check needs both lists empty.

## Deploy to Cloudflare, step by step

Do these once, in order. Steps 1 to 5 put the website and its starter photos online. Steps 6 to 8 turn on the admin panel, which stays locked for everyone until they are done.

Everything except step 5 is done in the [Cloudflare dashboard](https://dash.cloudflare.com). No ids need copying into the code: wrangler finds the databases and buckets by name.

1. **Databases:** under **Storage & databases** > **D1**, create two databases named exactly `lahari-db` (home page) and `lahari-site-db` (everything else, including the admin panel).

2. **Buckets:** enable **R2**, then create two buckets named exactly `lahari-media` and `lahari-site-media`.

3. **Site:** under **Workers & Pages** > **Create** > **Import a repository**, pick this repository. Then set:

   | Setting | Value |
   |---|---|
   | Project name | `lahari-website` (must match `name` in `wrangler.jsonc`) |
   | Production branch | `main` |
   | Build command | `npm run build:worker` |
   | Deploy command | `npm run db:migrate:remote && npx opennextjs-cloudflare deploy` |
   | Builds for non-production branches | Off |

4. **Permission:** the deploy command changes the databases, but the build token Cloudflare creates does not include D1. Find the token's name under the Worker's **Settings** > **Build** > **API token**, add **Account** > **D1** > **Edit** to it under **My Profile** > **API Tokens**, then retry the build. Until this is done, the deploy step fails.

5. **Starter photos:** on a computer with Node.js 22, in this project's folder, run:

   ```sh
   npm install
   npx wrangler login
   npm run media:load -- --remote
   ```

6. **Admin login:** open **Zero Trust**. The first time, it asks for a team name and a plan. The Free plan is enough, though Cloudflare still asks for payment details.
   - Under **Integrations** > **Identity providers**, add **One-time PIN**. The owner then signs in with a code sent by email.
   - Under **Access controls** > **Applications**, create a **Self-hosted and private** application with a public hostname. Use the website's address and the path `admin`, with no `*`. This covers `/admin` and everything under it.
   - Add a policy with the action **Allow** that includes only the owner's email address, and choose One-time PIN as the login method.

7. **Connect the login to the website:** in the Worker's **Settings** > **Variables and Secrets**, add these two. Choose the type **Secret** for both, because a deploy removes plain text variables added here.

   | Name | Value |
   |---|---|
   | `ACCESS_TEAM_DOMAIN` | `https://<team name>.cloudflareaccess.com`. The team name is under **Zero Trust** > **Settings** |
   | `ACCESS_AUD` | The **Application Audience (AUD) Tag**, in the application's **Additional settings** |

8. **Check it:** open `/admin` in a private window. You should see a Cloudflare login page, and after the emailed code, the admin panel. Then sign out, open `/admin/api/products`, and check that you see the login page and no product list.

If `/admin` says "not found" after signing in, one of the two values in step 7 is missing or wrong.

After that, every push to `main` deploys. Changes made in the admin panel show on the website at the next page load, without a deploy.

When the website gets its own domain, add the new address with the path `admin` to the same Access application.

To deploy from a computer instead, run `npx wrangler login`, then `npm run deploy`.

## How the admin panel is protected

- The admin panel is reached only by typing `/admin`. No public page, sitemap or `robots.txt` may name it, and a browser test checks that.
- Cloudflare Access asks for a login before a request reaches the website.
- The website then checks Cloudflare's signed login token itself, on every admin page (`requireAdmin`) and every admin API call (`adminRoute`). If the two settings are missing, it refuses everyone. A unit test fails if a new admin page or API leaves the check out.
- `npm run dev` skips the login, so the admin panel opens on a developer's computer. Builds never do.

## Words and photos on the pages

`site/lib/page-content.ts` lists every word and photo the owner can change under `/admin/pages`. To make something new editable, add it to that list and read it in the page with `readPageContent`. It needs no migration, because the fallback in the list shows until the owner saves something else.

## Visitor statistics

The site stores one total per day for visits, page views, product views, items added to the cart and WhatsApp taps. It stores no names, addresses, devices or cookies. A mark in the browser's session storage stops one visit being counted twice.
