// Every word and photo on the public pages that the admin can change, apart from products,
// categories, works, services and contact details, which have screens of their own.
// The key is the row in "settings". A missing row shows the fallback, so a new field needs no migration.

import { PHOTO_KEY } from "./photos";

type Field = {
  label: string;
  kind: "short" | "long" | "photo";
  fallback: string;
  hint?: string;
  optional?: true; // may be left empty
};

const short = (label: string, fallback: string): Field => ({ label, kind: "short", fallback });
const long = (label: string, fallback: string): Field => ({ label, kind: "long", fallback });
const photo = (label: string, fallback: string): Field => ({ label, kind: "photo", fallback });

const pages = <P extends Record<string, { title: string; path: string; fields: Record<string, Field> }>>(all: P) => all;

export const PAGES = pages({
  shared: {
    title: "Every page",
    path: "/",
    fields: {
      site_logo: {
        label: "Logo",
        kind: "photo",
        fallback: "",
        optional: true,
        hint: "Shown on a cream background, so a white or very pale logo won't be visible. Without one, the business name is shown.",
      },
      tagline: short("Slogan", "One home, from the walls to the sofa."),
      intro: long("Line under the slogan", "We plan your interior and build the furniture for it."),
      nav_interior: short("Menu: interior", "Interior"),
      nav_furniture: short("Menu: furniture", "Furniture"),
      nav_services: short("Menu: services", "Services"),
      nav_contact: short("Menu: contact", "Contact"),
      chat_button: short("WhatsApp button", "Chat on WhatsApp"),
      chat_message: long("WhatsApp message from that button", "Hi, I have a question."),
      missing_title: short("Page not found: heading", "This page isn’t here"),
      missing_text: long("Page not found: text", "The address may be wrong, or the page is not ready yet."),
    },
  },
  home: {
    title: "Home page",
    path: "/",
    fields: {
      home_welcome: short("Welcome on the opening doors", "Welcome to Lahari Furnitures and Interiors"),
      home_skip: short("Button that skips the opening doors", "Skip"),
      home_hero_photo: photo("Large photo at the top", "stock-service-home"),
      home_hero_alt: short("What that photo shows, for people who can't see it", "A finished living room"),
      home_hero_title: short("Main heading", "Interior and furniture, one masterpiece of a home"),
      home_hero_text: short("Line under the main heading", "Interior work and furniture, planned as one"),
      home_plan_button: short("Button under the main heading, to the budget questions", "Plan my interior"),
      home_statement_text: long(
        "Large sentence after that photo",
        "A home feels right when the walls, the light and the furniture are planned together",
      ),
      home_story_title: short("Room being built: heading", "From an empty room to home"),
      home_step_1: short("Room being built: step 1", "It starts with an empty room"),
      home_step_2: short("Room being built: step 2", "Walls and flooring set the mood"),
      home_step_3: short("Room being built: step 3", "Light makes it warm"),
      home_step_4: short("Room being built: step 4", "A rug marks where people gather"),
      home_step_5: short("Room being built: step 5", "The sofa takes its place"),
      home_step_6: short("Room being built: step 6", "A table within easy reach"),
      home_step_7: short("Room being built: step 7", "Storage and art on the walls"),
      home_step_8: short("Room being built: step 8", "A chair and some green"),
      home_step_9: short("Room being built: step 9", "One finished home"),
      home_story_note: short("Room being built: note", "3D illustration"),
      home_interior_title: short("Interior part: heading", "Interiors"),
      home_interior_button: short("Interior part: button", "See all work"),
      home_furniture_title: short("Furniture part: heading", "Furniture"),
      home_closing_title: short("Last part: heading", "Let's design your home"),
      home_closing_button: short("Last part: WhatsApp button", "Chat on WhatsApp"),
      home_whatsapp_message: long("WhatsApp message", "Hi, I visited your website and would love help designing my home."),
      home_search_text: long("Text under the link in Google", "Interior work and furniture for your home, planned together. See our work and chat with us on WhatsApp."),
    },
  },
  interior: {
    title: "Interior page",
    path: "/interior",
    fields: {
      interior_page_title: short("Heading", "Interiors"),
      interior_page_text: long("Text under the heading", "Pick a room to see the work, then plan your own below"),
      interior_empty_title: short("Room with no work yet: heading ({room} becomes its name)", "No {room} work to show yet"),
      interior_empty_text: long("Room with no work yet: text", "Tell us about yours and we can talk it through."),
      budget_title: short("Budget questions: heading", "Plan your budget"),
      budget_place_question: short("Question 1, place", "What kind of place is it?"),
      budget_areas_question: short("Question 2, areas", "Which areas should we design?"),
      budget_rooms_question: short("Question 3, rooms", "How many rooms?"),
      budget_amount_question: short("Question 4, budget", "What is your budget?"),
      budget_ready_title: short("Last card", "Your plan"),
      budget_message: long("WhatsApp message starts with", "Hi, I want interior work for my place."),
      budget_button: short("WhatsApp button on the last card", "Contact us on WhatsApp"),
      budget_house_areas: long("Areas for a house, with commas between", "Kitchen, Bedroom, Living Room, Dining Area, Worship Area, Bathroom, Office"),
      budget_apartment_areas: long(
        "Areas for an apartment, with commas between",
        "Kitchen, Bedroom, Living Room, Dining Area, Worship Area, Bathroom, Office, Balcony",
      ),
      budget_office_areas: long("Areas for an office, with commas between", "Reception, Workstations, Cabin, Meeting Room, Pantry, Washroom"),
      budget_shop_areas: long("Areas for a shop, with commas between", "Shopfront, Display Area, Billing Counter, Trial Room, Storage, Washroom"),
      budget_other_areas: long("Areas for other places, with commas between", "Whole Space, Entrance, Seating Area, Kitchen, Storage, Washroom"),
    },
  },
  furniture: {
    title: "Furniture page",
    path: "/furniture",
    fields: {
      furniture_title: short("Heading", "Furniture for every room"),
      furniture_text: long("Text under the heading", "Choose a category to see the pieces."),
      furniture_categories_button: short("Button to the categories", "See categories"),
      furniture_products_button: short("Button to all products", "See all products"),
      furniture_all_title: short("Name of the page with every product", "All Products"),
      furniture_empty_text: long("Shown when a category has no products", "There are no products here yet."),
      furniture_search_text: long("Text under the link in Google", "See our furniture by category, with prices, and order on WhatsApp."),
    },
  },
  cart: {
    title: "Cart",
    path: "/cart",
    fields: {
      cart_title: short("Heading", "Your cart"),
      cart_empty_text: long("Shown when the cart is empty", "Your cart is empty."),
      cart_button: short("Order button", "Order / Enquiry"),
      cart_note: long("Text under the order button", "Opens WhatsApp with your list ready to send."),
      cart_message: long("WhatsApp message starts with", "Hi, I am interested in these products:"),
    },
  },
  services: {
    title: "Services page",
    path: "/services",
    fields: {
      services_title: short("Heading", "Services"),
      services_text: long("Text under the heading", "Tap a service to read more."),
      services_empty_text: long("Shown when there are no services", "Our services will be listed here soon."),
      services_button: short("WhatsApp button on each service", "Enquire on WhatsApp"),
      services_message: long("WhatsApp message starts with (the service name follows)", "Hi, I am interested in this service:"),
      services_search_text: long("Text under the link in Google", "See what each of our services covers, and ask about it on WhatsApp."),
    },
  },
  contact: {
    title: "Contact page",
    path: "/contact",
    fields: {
      contact_title: short("Heading", "Contact"),
      contact_text: long("Text under the heading", "Chat, call or visit us, or answer four short questions."),
      contact_visit_title: short("Address part: heading", "Visit us"),
      contact_form_title: short("Questions: heading", "Send us your details"),
      contact_name_question: short("Question 1, name", "What is your name?"),
      contact_phone_question: short("Question 2, phone", "What is your phone number?"),
      contact_interest_question: short("Question 3, interest", "What are you interested in?"),
      contact_other_interest: short("Question 3, last choice", "Something else"),
      contact_message_question: short("Question 4, message", "What would you like to tell us?"),
      contact_message: long("WhatsApp message starts with", "Hi, I would like to get in touch."),
      contact_search_text: long(
        "Text under the link in Google",
        "Chat with us on WhatsApp, or answer four short questions and send them as one message.",
      ),
    },
  },
});

export type PageName = keyof typeof PAGES;
export type PageContent<P extends PageName> = Record<keyof (typeof PAGES)[P]["fields"], string>;
export type ContentField = Field & { key: string };

export const MAX_SHORT = 80;
export const MAX_LONG = 500;

export function fieldsOf(page: PageName): ContentField[] {
  return Object.entries(PAGES[page].fields as Record<string, Field>).map(([key, field]) => ({ key, ...field }));
}

export const CONTENT_FIELDS: ReadonlyMap<string, ContentField> = new Map(
  (Object.keys(PAGES) as PageName[]).flatMap(fieldsOf).map((field) => [field.key, field]),
);

function problemWith(field: ContentField | undefined, value: unknown): string | null {
  if (!field) return "This can't be changed here.";
  if (typeof value !== "string") return "Enter some text.";
  const text = value.trim();
  if (text === "") return field.optional ? null : field.kind === "photo" ? "Add a photo." : "This can't be empty.";
  if (field.kind === "photo") return PHOTO_KEY.test(text) ? null : "This photo can't be used. Remove it and add it again.";
  const max = field.kind === "short" ? MAX_SHORT : MAX_LONG;
  if (text.length > max) return `Keep this to ${max} characters or fewer.`;
  return field.kind === "short" && /[\r\n]/.test(text) ? "Keep this on one line." : null;
}

// What is wrong with each value, by key. An empty result means every change can be saved.
export function checkPageContent(changes: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(changes)
      .map(([key, value]) => [key, problemWith(CONTENT_FIELDS.get(key), value)] as const)
      .filter((entry): entry is readonly [string, string] => entry[1] !== null),
  );
}

// The words and photos of one public page.
export async function readPageContent<P extends PageName>(db: D1Database, page: P): Promise<PageContent<P>> {
  const fields = fieldsOf(page);
  const { results } = await db
    .prepare("SELECT key, value FROM settings WHERE key IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(fields.map(({ key }) => key)))
    .all<{ key: string; value: string }>();
  const stored = new Map(results.map(({ key, value }) => [key, value]));
  return Object.fromEntries(fields.map(({ key, fallback }) => [key, stored.get(key) ?? fallback])) as PageContent<P>;
}
