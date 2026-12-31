# Lahari Furnitures and Interior: website plan

An interactive, phone-first website for an interior design and furniture business, plus an admin panel the client runs alone. Visitors are 18 to 60 years old. Every journey ends in a WhatsApp chat with the client.

Read "Decisions" plus the one step you are working on. Create a folder for a step's notes only when that step starts.

## Decisions

| Topic | Decision | Why |
|---|---|---|
| Framework | Next.js 16 App Router, TypeScript, Tailwind | Next.js was requested |
| Hosting | Cloudflare Workers through `@opennextjs/cloudflare` | Cloudflare now suggests vinext first, but it is still beta |
| Deploys | Cloudflare builds from GitHub, on Linux | OpenNext does not fully support Windows builds |
| Data | Cloudflare D1, with prepared statements | A few small tables; no ORM needed |
| Backup copy | Neon (Postgres). A scheduled job copies D1 to it; the site never reads from Neon. Built in step 11 | Chosen by the user, as a second copy just in case |
| Images | R2. The admin's browser resizes each upload to 800 px and 1600 px WebP | No paid image service |
| Admin login | Cloudflare Access, email one-time code. The app also verifies the Access token | No passwords to store or leak |
| Cart and calculator answers | Browser `localStorage` | No customer accounts or customer data on the server |
| Motion | CSS for feedback and the intro, GSAP ScrollTrigger for scroll scenes, Lenis for smooth scrolling | Asked for by the client |
| Money | Whole rupees as integers, shown with `en-IN` formatting (5,00,00,000) | Indian number grouping |

## Rules for every step

- Design at 375 px wide first, then tablet and desktop.
- Body text at least 18 px, tap targets at least 48 px, text contrast at least 4.5:1.
- Everything works by tap and by keyboard. No feature depends on hover.
- Animations are on for every visitor, with no off switch. A device set to reduce motion gets a calmer version: fades only, no door video, nothing pinned, no smooth scrolling (the client's decision, 2026-12-31).
- Text, prices and photos come from the database, never from page code.
- The WhatsApp number is one setting, read in one place.

## Pages

| Route | Purpose |
|---|---|
| `/` | The story: interior and furniture become one home |
| `/interior`, `/interior/[category]` | Interior work by room, then the budget calculator |
| `/furniture` | Furniture landing page and category cards |
| `/furniture/products`, `/furniture/[category]` | All products, or one category |
| `/cart` | Chosen products, then Order / Enquiry |
| `/services` | Services that open to show details |
| `/contact` | One question per card, plus a direct WhatsApp button |
| `/admin` | Content, prices, photos and statistics |

## Step 1: Foundation

Create the Next.js project and make it deploy to Cloudflare.

- Set up D1 and R2 bindings, for local development and production.
- Add type checking, linting, unit tests and Playwright.
- Every push to GitHub's main branch deploys.

Done when: a starter page is live on a workers.dev address, it reads one row from D1, and all checks pass.

## Step 2: Data model and starter content

Create the tables and fill them with starter content.

- Tables: `categories` (kind: interior or furniture), `projects`, `products`, `services`, `settings`.
- Products have name, tag (a unique code such as SOFA-012), description, price, photo, and a visible flag.
- Use free-licence stock photos (Unsplash or Pexels). Record each source and licence.
- Mark all stock content as placeholder in the database, so launch can check for leftovers.

Done when: migrations run on an empty database, every category has content, and every image has a recorded licence.

## Step 3: Design system and site shell

Set the look once, for both the website and the admin panel.

- Colours start from cream. The polygon from the loading screen becomes the recurring shape in image crops, dividers and buttons.
- Build the colour and type tokens, header, mobile menu, footer, buttons, cards and image frame.
- Show the direction on a phone-sized page and get approval before other pages are built.

Done when: the user approves the direction, and all parts pass the contrast and tap-size rules.

## Step 4: Home page

Tell one story by scrolling: interior and furniture become one home.

- Intro once per visit, then hero, statement, the room taken apart and put back, 4 stacking interior cards, a sideways furniture gallery and a WhatsApp close.
- The room comes apart in four steps: all of it, the room alone, the furniture alone, together again. Rendered by `scripts/render-story.py`; the words are in `components/home/room-story.ts` until they get keys in D1.
- The WhatsApp number in migration 0008 is out of date; the client gave +91 831 008 4646.

Done when: all links reach the right category, the story still reads correctly without animation, and the largest image appears within 2.5 s on a mid-range phone over 4G.

## Step 5: Interior page

- A category bar at the top: kitchen, bedroom, living room and the rest.
- All works show first. Tapping a category filters to that room and has its own shareable address.
- Every work has photos and a description, and opens in a larger view.

Done when: filtering works, back and refresh keep the chosen category, and an empty category shows a helpful message.

## Step 6: Budget calculator

At the end of the interior page, one question at a time with a progress marker and a back button.

1. Which place: house, office and others.
2. Which areas: living hall, kitchen, bedroom, worship area and the rest. Several can be chosen.
3. How many rooms in total.
4. Budget: a slider from ₹50,000 to ₹5,00,00,000. It moves in proportional steps, because an even scale would squeeze every budget under ₹10 lakh into 2% of the bar.
5. Contact: opens WhatsApp with the message ready.

Message: `Hi, I want interior work for my place. Place: House. Areas: Kitchen, Bedroom. Total rooms: 4. Budget: ₹12,00,000.`

Done when: tests cover the message and both ends of the slider, answers survive a refresh, and the link opens WhatsApp with the right text.

## Step 7: Furniture, products and cart

- `/furniture` opens like a home page, then shows category cards.
- Product pages have a sticky bar with every category and All Products.
- Each product shows photo, name, description, price and an Add button.
- The cart allows quantity changes and removal, and has one button: Order / Enquiry.
- The cart stores product ids and quantities, and reads current prices from the database.

Message: `Hi, I am interested in these products:` then one line per product with name, tag, quantity and price, then the total.

Done when: tests cover the message, a changed price shows correctly in an existing cart, and a hidden product is removed with a notice.

## Step 8: Services and contact

- Services: each service opens in place to show its description and photo.
- Contact: one card per question (name, what they need, location, preferred time), then WhatsApp with the message ready. A direct WhatsApp button is always visible.

Done when: both pages work by keyboard, going back keeps earlier answers, and nothing typed is sent to our server.

## Step 9: Admin panel

Same design system as the website, and usable on a phone.

- Login through Cloudflare Access, limited to the client's email.
- Add, edit, hide and delete interior works, products, categories and services.
- Change photos, names, descriptions, prices, tags and the WhatsApp number.
- Every page and every save checks the login on the server.

Done when: an edit shows on the website on the next page load, saves without a valid login are refused, and bad files or prices give a clear error.

## Step 10: Visitor statistics

- Count visits (once per browser session), page views, products added to cart and WhatsApp clicks, as daily totals.
- Store no names, IP addresses or tracking cookies.
- The admin home shows today, 7 days and 30 days, plus the most viewed products.

Done when: test visits match the totals shown, admin pages and known bots are not counted, and a failed count never breaks a page.

## Step 11: Security review

- Review the login checks, input validation, file uploads, database queries and public endpoints, and fix what is found.
- Add security headers, a content security policy and rate limits on public writes.
- Set up a scheduled copy of D1 to Neon, and practise one restore. The connection string is a Cloudflare secret, never in the repository.

Done when: no critical or high findings remain, security headers are live, and a restore has been tested.

## Step 12: Opening sequence and motion

1. The polygon draws itself on plain cream with a count to 100%, tied to the door video's real download. After 6 s it goes on without the doors.
2. The walnut doors appear and open, and the camera walks through, into the room that the home page builds later. Rendered by `scripts/render-doors.py`.
3. "Welcome to Lahari Furnitures and Interiors" over the hero photo, in the place where the headline then appears. The client dropped the "What are you interested in?" question.

It plays once per browser session and can be skipped. The page is already loaded underneath, so search engines and shared links still work. After that, add page transitions, card and cart feedback and scroll effects across the site.

Done when: it does not replay in the same session, animation stays smooth on a mid-range Android phone, and it plays on every device.

## Step 13: Launch check

- End-to-end tests for the three journeys: calculator to WhatsApp, cart to WhatsApp, admin edit to website.
- Test on real Android and iPhone devices.
- Confirm that no placeholder photos, products, prices or services are left.

Done when: all journeys pass on phone and desktop sizes, the placeholder check is empty, and the client has approved the live site.

## Needed from the client

| What | Needed by |
|---|---|
| WhatsApp number. Given by the client on 2026-12-31: +91 831 008 4646. The setting in migration 0008 still has the old one | Step 6 |
| Logo file, if there is one | Step 3 |
| List of services | Step 8 |
| Admin email address | Step 9 |
| Domain name, plus Cloudflare and GitHub accounts | Step 1 for the accounts, step 13 for the domain |
| Real photos, products and prices | Step 13 |
