// All the interior page's content. Plain data only, so it can move into D1 with the admin panel.
// "photos" are photo keys, as in the content tables. The WhatsApp number is the whatsapp_number setting.

export type Category = { slug: string; name: string };
export type Work = { id: string; category: string; title: string; description: string; sample: boolean; photos: string[] };
export type Place = { name: string; areas: string[] };

const HOME_AREAS = ["Kitchen", "Bedroom", "Living Room", "Dining Area", "Worship Area", "Bathroom", "Office"];

const categories: Category[] = [
  { slug: "kitchen", name: "Kitchen" },
  { slug: "bedroom", name: "Bedroom" },
  { slug: "living-hall", name: "Living Room" },
  { slug: "worship-area", name: "Worship Area" },
  { slug: "bathroom", name: "Bathroom" },
  { slug: "home-office", name: "Office" },
];

const works: Work[] = [
  { id: "kitchen-grey", category: "kitchen", title: "Grey modular kitchen", description: "Handle-less grey cabinets, a marble-look backsplash and lights under the wall units.", sample: true, photos: ["stock-kitchen"] },
  { id: "bedroom-calm", category: "bedroom", title: "Calm master bedroom", description: "A wood-panelled headboard wall, grey bedding and a reading chair.", sample: true, photos: ["stock-bedroom"] },
  { id: "living-light", category: "living-hall", title: "Light living room", description: "Cream seating, a round coffee table and woven mirrors.", sample: true, photos: ["stock-living-hall"] },
  { id: "dining-family", category: "living-hall", title: "Family dining room", description: "A long wooden table with dark chairs, hanging lamps and curtains.", sample: true, photos: ["stock-dining-area"] },
  { id: "worship-shelf", category: "worship-area", title: "Home worship shelf", description: "A wooden altar with a red cloth for idols, lamps and offerings.", sample: true, photos: ["stock-worship-area"] },
  { id: "office-window", category: "home-office", title: "Study by the window", description: "A desk facing the window, with drawers and a day bed.", sample: true, photos: ["stock-home-office"] },
];

const places: Place[] = [
  { name: "House", areas: HOME_AREAS },
  { name: "Apartment", areas: [...HOME_AREAS, "Balcony"] },
  { name: "Office", areas: ["Reception", "Workstations", "Cabin", "Meeting Room", "Pantry", "Washroom"] },
  { name: "Shop", areas: ["Shopfront", "Display Area", "Billing Counter", "Trial Room", "Storage", "Washroom"] },
  { name: "Other", areas: ["Whole Space", "Entrance", "Seating Area", "Kitchen", "Storage", "Washroom"] },
];

export const INTERIOR = {
  title: "Interiors",
  intro: "Pick a room to see the work, then plan your own below",
  allLabel: "All",
  categories,
  works,
  // Old links keep working: the slug on the left now opens the one on the right.
  moved: { "dining-area": "living-hall" } as Record<string, string>,
  sampleLabel: "Sample photo",
  empty: { title: "No {room} work to show yet", text: "Tell us about yours and we can talk it through.", all: "See all work", plan: "Plan my space" },
  gallery: { close: "Close", previous: "Previous", next: "Next" },
  planner: {
    title: "Plan your budget",
    progress: "Question {n} of {total}",
    back: "Back",
    next: "Next",
    summary: "See summary",
    questions: { place: "What kind of place is it?", areas: "Which areas should we design?", rooms: "How many rooms?", budget: "What is your budget?" },
    areasHint: "Choose one or more",
    errors: { place: "Choose a place to continue", areas: "Choose at least one area" },
    fewer: "One room fewer",
    more: "One room more",
    done: "Your plan",
    labels: { place: "Place", areas: "Areas", rooms: "Rooms", budget: "Budget" },
    contact: "Contact us on WhatsApp",
    greeting: "Hi, I want interior work for my place.",
    places,
  },
};

export type InteriorData = typeof INTERIOR;
