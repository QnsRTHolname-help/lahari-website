# Plan-Orchestrate Result

**Plan**: `docs/plan.md`
**Lang**: `typescript` (from the plan; the project has no code yet)
**ECC mode**: `legacy`
**Steps**: 13
**Scope**: all

> The `/orchestrate` command is not installed on this computer, so pasting these lines will not work yet. Asking Claude to "start step 1" runs the same agents in the same order.

## Steps overview

| # | Title | Tags | Chain |
|---|---|---|---|
| 1 | Foundation | impl | `tdd-guide,typescript-reviewer` |
| 2 | Data model and starter content | impl, db | `tdd-guide,database-reviewer,typescript-reviewer` |
| 3 | Design system and site shell | impl | `tdd-guide,typescript-reviewer` |
| 4 | Home page | impl | `tdd-guide,typescript-reviewer` |
| 5 | Interior page | impl | `tdd-guide,typescript-reviewer` |
| 6 | Budget calculator | impl | `tdd-guide,typescript-reviewer` |
| 7 | Furniture, products and cart | impl | `tdd-guide,typescript-reviewer` |
| 8 | Services and contact | impl | `tdd-guide,typescript-reviewer` |
| 9 | Admin panel | impl, db, security | `tdd-guide,database-reviewer,typescript-reviewer,security-reviewer` |
| 10 | Visitor statistics | impl, db | `tdd-guide,database-reviewer,typescript-reviewer` |
| 11 | Security review | security, review | `security-reviewer,typescript-reviewer,code-reviewer` |
| 12 | Opening sequence and motion | impl | `tdd-guide,typescript-reviewer` |
| 13 | Launch check | test | `tdd-guide,e2e-runner` |

---

## Step 1: Foundation

**Intent**: Create the Next.js project and deploy it to Cloudflare.
**Tags**: impl
**Chain rationale**: Type review closes the chain.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-1] Create a Next.js 16 App Router TypeScript project with Tailwind, deployed to Cloudflare Workers via @opennextjs/cloudflare. Add D1 and R2 bindings for local and production, type checking, lint, unit tests and Playwright. Deploy from GitHub main using Cloudflare builds; Acceptance: starter page live on workers.dev; it reads one row from D1; all checks pass"
```

## Step 2: Data model and starter content

**Intent**: Create the tables and fill them with licensed placeholder content.
**Tags**: impl, db
**Chain rationale**: impl + db: the database reviewer checks the migrations before the type review.

```bash
/orchestrate custom "tdd-guide,database-reviewer,typescript-reviewer" "[Plan: docs/plan.md#step-2] Create D1 migrations for categories, projects, products (unique tag, integer rupee price, visible flag), services and settings. Seed with free-licence Unsplash or Pexels photos in R2, recording source and licence, and flag all stock rows as placeholder; Acceptance: migrations run on an empty database; every category has content; every image has a recorded licence"
```

## Step 3: Design system and site shell

**Intent**: Set one look for the website and the admin panel.
**Tags**: impl
**Chain rationale**: No design agent is in the catalogue, so the prompt names the installed design skills.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-3] Use the design-taste-frontend and emil-design-eng skills to build a phone-first design system on cream with a recurring polygon shape: colour and type tokens, header, mobile menu, footer, buttons, cards, image frame. Show one phone-sized page and wait for user approval; Acceptance: user approves the direction; contrast is at least 4.5:1; tap targets are at least 48 px and body text 18 px"
```

## Step 4: Home page

**Intent**: Tell the story of interior and furniture becoming one home.
**Tags**: impl
**Chain rationale**: Type review closes the chain.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-4] Build / phone-first: large interior hero photo, interior section with 4 photos, furniture section with 4 categories, and a scroll story where polygon pieces of interior and furniture photos join into one finished room. Content comes from D1; Acceptance: all links reach the right category; the story reads correctly with reduced motion; largest image appears within 2.5 s on a mid-range phone over 4G"
```

## Step 5: Interior page

**Intent**: Show all interior work, filtered by room.
**Tags**: impl
**Chain rationale**: Type review closes the chain.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-5] Build /interior and /interior/[category]: a top category bar (kitchen, bedroom, living room and the rest), all works shown first, tapping a category filters the works, and each work has photos, a description and a larger view. Content comes from D1; Acceptance: each category has a shareable address; back and refresh keep the choice; an empty category shows a helpful message"
```

## Step 6: Budget calculator

**Intent**: Ask one question at a time, then open WhatsApp with the answers.
**Tags**: impl
**Chain rationale**: Tests come first because the message and the slider scale are real logic.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-6] Add a calculator at the end of the interior page, one question at a time with back and progress: place, areas (several allowed), total rooms, budget slider from 50,000 to 5,00,00,000 rupees in proportional steps, then a Contact button opening WhatsApp with the answers pre-written; Acceptance: tests cover the message and both slider ends; answers survive refresh; the link opens WhatsApp with the right text"
```

## Step 7: Furniture, products and cart

**Intent**: Browse furniture, fill a cart and send it as a WhatsApp enquiry.
**Tags**: impl
**Chain rationale**: Tests come first because the cart totals and message are real logic.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-7] Build /furniture (landing, then category cards), /furniture/products and /furniture/[category] with a sticky bar of all categories plus All Products, Add buttons, and /cart with quantities and an Order / Enquiry button that opens WhatsApp listing name, tag, quantity, price and total. Keep ids and quantities in localStorage; Acceptance: tests cover the message; carts show current D1 prices; hidden products are removed with a notice"
```

## Step 8: Services and contact

**Intent**: Explain the services and make contact easy.
**Tags**: impl
**Chain rationale**: Type review closes the chain.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-8] Build /services, where each service opens in place to show its description and photo, and /contact, with one card per question (name, need, location, preferred time) ending in a pre-written WhatsApp message, plus an always-visible WhatsApp button; Acceptance: both pages work by keyboard; going back keeps earlier answers; nothing typed is sent to our server"
```

## Step 9: Admin panel

**Intent**: Let the client run all content alone.
**Tags**: impl, db, security
**Chain rationale**: Login and saves are sensitive, so the security reviewer closes the chain.

```bash
/orchestrate custom "tdd-guide,database-reviewer,typescript-reviewer,security-reviewer" "[Plan: docs/plan.md#step-9] Build a phone-friendly /admin in the site design system behind Cloudflare Access, verifying the Access token on every page and save. Add, edit, hide and delete works, products, categories and services; change photos (resized in the browser, stored in R2), text, prices, tags and the WhatsApp number; Acceptance: edits show on the next page load; saves without a valid login are refused; bad files or prices give a clear error"
```

## Step 10: Visitor statistics

**Intent**: Show the client how the site is doing without tracking people.
**Tags**: impl, db
**Chain rationale**: impl + db: the database reviewer checks the counters.

```bash
/orchestrate custom "tdd-guide,database-reviewer,typescript-reviewer" "[Plan: docs/plan.md#step-10] Count visits (once per browser session), page views, cart adds and WhatsApp clicks as daily totals in D1, with no names, IP addresses or tracking cookies. Show today, 7 days, 30 days and most viewed products on the admin home; Acceptance: test visits match the totals; admin pages and known bots are not counted; a failed count never breaks a page"
```

## Step 11: Security review

**Intent**: Find and fix weaknesses before launch.
**Tags**: security, review
**Chain rationale**: security comes first in the table; the review chain is added after it.

```bash
/orchestrate custom "security-reviewer,typescript-reviewer,code-reviewer" "[Plan: docs/plan.md#step-11] Audit login checks, input validation, uploads, database queries and public endpoints, and fix what is found. Add security headers, a content security policy and rate limits on public writes, and set up database backup; Acceptance: no critical or high findings remain; security headers are live; one restore has been tested"
```

## Step 12: Opening sequence and motion

**Intent**: Add the loading screen, door opening, welcome choice and site-wide motion.
**Tags**: impl
**Chain rationale**: Type review closes the chain.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-12] Build the opening: cream screen with a centre polygon counting to 100% in 2.5 s at most, door split, the text Welcome to LAHARI FURNITURES AND INTERIOR, then Interior, Furniture or Both opening /interior, /furniture or /. Then add page, card and cart motion using emil-design-eng; Acceptance: all three choices work; it can be skipped and plays once per session; it is smooth on a mid-range Android phone, with a reduced-motion version"
```

## Step 13: Launch check

**Intent**: Prove the full journeys work and no placeholder content is left.
**Tags**: test
**Chain rationale**: The e2e runner is the validator for test steps.

```bash
/orchestrate custom "tdd-guide,e2e-runner" "[Plan: docs/plan.md#step-13] Write and run end-to-end tests at phone and desktop sizes for calculator to WhatsApp, cart to WhatsApp, and admin edit to website. Check that no placeholder photos, products, prices or services remain, and list the checks to do on real Android and iPhone devices; Acceptance: all journeys pass at both sizes; the placeholder check is empty; the client approves the live site"
```

## Batch execution

Run in order, one at a time. Step 3 waits for design approval.

```bash
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-1] Create a Next.js 16 App Router TypeScript project with Tailwind, deployed to Cloudflare Workers via @opennextjs/cloudflare. Add D1 and R2 bindings for local and production, type checking, lint, unit tests and Playwright. Deploy from GitHub main using Cloudflare builds; Acceptance: starter page live on workers.dev; it reads one row from D1; all checks pass"
/orchestrate custom "tdd-guide,database-reviewer,typescript-reviewer" "[Plan: docs/plan.md#step-2] Create D1 migrations for categories, projects, products (unique tag, integer rupee price, visible flag), services and settings. Seed with free-licence Unsplash or Pexels photos in R2, recording source and licence, and flag all stock rows as placeholder; Acceptance: migrations run on an empty database; every category has content; every image has a recorded licence"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-3] Use the design-taste-frontend and emil-design-eng skills to build a phone-first design system on cream with a recurring polygon shape: colour and type tokens, header, mobile menu, footer, buttons, cards, image frame. Show one phone-sized page and wait for user approval; Acceptance: user approves the direction; contrast is at least 4.5:1; tap targets are at least 48 px and body text 18 px"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-4] Build / phone-first: large interior hero photo, interior section with 4 photos, furniture section with 4 categories, and a scroll story where polygon pieces of interior and furniture photos join into one finished room. Content comes from D1; Acceptance: all links reach the right category; the story reads correctly with reduced motion; largest image appears within 2.5 s on a mid-range phone over 4G"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-5] Build /interior and /interior/[category]: a top category bar (kitchen, bedroom, living room and the rest), all works shown first, tapping a category filters the works, and each work has photos, a description and a larger view. Content comes from D1; Acceptance: each category has a shareable address; back and refresh keep the choice; an empty category shows a helpful message"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-6] Add a calculator at the end of the interior page, one question at a time with back and progress: place, areas (several allowed), total rooms, budget slider from 50,000 to 5,00,00,000 rupees in proportional steps, then a Contact button opening WhatsApp with the answers pre-written; Acceptance: tests cover the message and both slider ends; answers survive refresh; the link opens WhatsApp with the right text"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-7] Build /furniture (landing, then category cards), /furniture/products and /furniture/[category] with a sticky bar of all categories plus All Products, Add buttons, and /cart with quantities and an Order / Enquiry button that opens WhatsApp listing name, tag, quantity, price and total. Keep ids and quantities in localStorage; Acceptance: tests cover the message; carts show current D1 prices; hidden products are removed with a notice"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-8] Build /services, where each service opens in place to show its description and photo, and /contact, with one card per question (name, need, location, preferred time) ending in a pre-written WhatsApp message, plus an always-visible WhatsApp button; Acceptance: both pages work by keyboard; going back keeps earlier answers; nothing typed is sent to our server"
/orchestrate custom "tdd-guide,database-reviewer,typescript-reviewer,security-reviewer" "[Plan: docs/plan.md#step-9] Build a phone-friendly /admin in the site design system behind Cloudflare Access, verifying the Access token on every page and save. Add, edit, hide and delete works, products, categories and services; change photos (resized in the browser, stored in R2), text, prices, tags and the WhatsApp number; Acceptance: edits show on the next page load; saves without a valid login are refused; bad files or prices give a clear error"
/orchestrate custom "tdd-guide,database-reviewer,typescript-reviewer" "[Plan: docs/plan.md#step-10] Count visits (once per browser session), page views, cart adds and WhatsApp clicks as daily totals in D1, with no names, IP addresses or tracking cookies. Show today, 7 days, 30 days and most viewed products on the admin home; Acceptance: test visits match the totals; admin pages and known bots are not counted; a failed count never breaks a page"
/orchestrate custom "security-reviewer,typescript-reviewer,code-reviewer" "[Plan: docs/plan.md#step-11] Audit login checks, input validation, uploads, database queries and public endpoints, and fix what is found. Add security headers, a content security policy and rate limits on public writes, and set up database backup; Acceptance: no critical or high findings remain; security headers are live; one restore has been tested"
/orchestrate custom "tdd-guide,typescript-reviewer" "[Plan: docs/plan.md#step-12] Build the opening: cream screen with a centre polygon counting to 100% in 2.5 s at most, door split, the text Welcome to LAHARI FURNITURES AND INTERIOR, then Interior, Furniture or Both opening /interior, /furniture or /. Then add page, card and cart motion using emil-design-eng; Acceptance: all three choices work; it can be skipped and plays once per session; it is smooth on a mid-range Android phone, with a reduced-motion version"
/orchestrate custom "tdd-guide,e2e-runner" "[Plan: docs/plan.md#step-13] Write and run end-to-end tests at phone and desktop sizes for calculator to WhatsApp, cart to WhatsApp, and admin edit to website. Check that no placeholder photos, products, prices or services remain, and list the checks to do on real Android and iPhone devices; Acceptance: all journeys pass at both sizes; the placeholder check is empty; the client approves the live site"
```
