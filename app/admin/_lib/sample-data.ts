// Invented content that lets the admin screens be tried before the database is connected.
import type { AdminCategory, AdminRecords, AdminStats, ContactDetails, StatTotals } from "../../../lib/admin/contract";

const sample = { visible: true, isPlaceholder: true };

type CategorySeed = [id: number, kind: AdminCategory["kind"], slug: string, name: string, photo: string];
const categories: CategorySeed[] = [
  [1, "interior", "kitchen", "Kitchen", "stock-kitchen"],
  [2, "interior", "bedroom", "Bedroom", "stock-bedroom"],
  [3, "interior", "living-hall", "Living Hall", "stock-living-hall"],
  [4, "interior", "worship-area", "Worship Area", "stock-worship-area"],
  [5, "interior", "dining-area", "Dining Area", "stock-dining-area"],
  [6, "interior", "home-office", "Home Office", "stock-home-office"],
  [7, "furniture", "sofas", "Sofas", "stock-sofa-green"],
  [8, "furniture", "beds", "Beds", "stock-bed-oak"],
  [9, "furniture", "dining-tables", "Dining Tables", "stock-table-solid-wood"],
  [10, "furniture", "chairs", "Chairs", "stock-chair-wood"],
];

type ProductSeed = [categoryId: number, tag: string, name: string, price: number, photo: string, description: string];
const products: ProductSeed[] = [
  [7, "SOFA-001", "Green velvet sofa", 42000, "stock-sofa-green", "Three-seat sofa in deep green velvet on wooden legs."],
  [7, "SOFA-002", "Grey fabric sofa", 36500, "stock-sofa-grey", "Three-seat sofa with loose cushions and a wooden base."],
  [8, "BED-001", "Oak double bed", 34000, "stock-bed-oak", "Low double bed with a light wood frame and headboard."],
  [8, "BED-002", "Walnut finish bed", 39500, "stock-bed-walnut", "Slim dark wood bed on fine metal legs."],
  [9, "DINE-001", "Solid wood dining set", 48000, "stock-table-solid-wood", "Rectangular wooden table with high-back chairs."],
  [9, "DINE-002", "Live edge dining table", 55000, "stock-table-live-edge", "A long table that keeps the natural edge of the wood."],
  [10, "CHAIR-001", "Wooden side chair", 4500, "stock-chair-wood", "Light wood chair with a curved back."],
  [10, "CHAIR-002", "Blue armchair", 14500, "stock-armchair", "Cushioned armchair in pale blue fabric on wooden legs."],
];

type WorkSeed = [categoryId: number, title: string, photo: string, description: string];
const works: WorkSeed[] = [
  [1, "Grey modular kitchen", "stock-kitchen", "Handle-less grey cabinets, a marble-look backsplash and lights under the wall units."],
  [2, "Calm master bedroom", "stock-bedroom", "A wood-panelled headboard wall, grey bedding and a reading chair."],
  [3, "Light living hall", "stock-living-hall", "Cream seating, a round coffee table and woven mirrors."],
  [4, "Home worship shelf", "stock-worship-area", "A wooden altar with a red cloth for idols, lamps and offerings."],
  [5, "Family dining room", "stock-dining-area", "A long wooden table with dark chairs, hanging lamps and curtains."],
  [6, "Study by the window", "stock-home-office", "A desk facing the window, with drawers and a day bed."],
];

type ServiceSeed = [name: string, photo: string, description: string];
const services: ServiceSeed[] = [
  ["Construction", "stock-service-home", "Building work for a new home or an added room."],
  ["Interior design", "stock-service-kitchen", "Planning and finishing for one room or the whole home."],
  ["Custom furniture", "stock-service-carpentry", "Furniture made to your size, wood and finish."],
  ["Renovation", "stock-living-hall", "New floors, walls and storage for a home you already live in."],
];

// itemCount is filled in by the sample client, which knows the current records.
export const sampleRecords = (): { [R in keyof AdminRecords]: AdminRecords[R][] } => ({
  categories: categories.map(([id, kind, slug, name, photo]) => ({ ...sample, id, kind, slug, name, photo, itemCount: 0 })),
  products: products.map(([categoryId, tag, name, price, photo, description], index) => ({
    ...sample, id: index + 1, categoryId, tag, name, price, description, photos: [photo],
  })),
  works: works.map(([categoryId, title, photo, description], index) => ({
    ...sample, id: index + 1, categoryId, title, description, photos: [photo],
  })),
  services: services.map(([name, photo, description], index) => ({ ...sample, id: index + 1, name, photo, description })),
});

export const sampleContact: ContactDetails = {
  siteName: "Lahari Furnitures and Interior",
  whatsappNumber: null,
  phone: null,
  address: null,
  mapUrl: null,
};

const VISITS = [18, 22, 19, 25, 31, 38, 35, 21, 24, 20, 27, 33, 41, 37, 23, 26, 22, 29, 36, 44, 40, 25, 28, 24, 31, 39, 47, 42, 30, 16];

export function sampleStats(today = new Date()): AdminStats {
  const days = VISITS.map((visits, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (VISITS.length - 1 - index));
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
    return { day, visits, pageViews: visits * 4 - 3, addToCart: Math.round(visits / 5), whatsappClicks: Math.round(visits / 9) };
  });
  const sum = (count: number): StatTotals =>
    days.slice(-count).reduce(
      (total, { visits, pageViews, addToCart, whatsappClicks }) => ({
        visits: total.visits + visits,
        pageViews: total.pageViews + pageViews,
        addToCart: total.addToCart + addToCart,
        whatsappClicks: total.whatsappClicks + whatsappClicks,
      }),
      { visits: 0, pageViews: 0, addToCart: 0, whatsappClicks: 0 },
    );
  return {
    today: sum(1),
    last7: sum(7),
    last30: sum(30),
    days,
    pages: [
      { path: "/", views: 1104 },
      { path: "/furniture", views: 742 },
      { path: "/interior", views: 688 },
      { path: "/furniture/sofas", views: 405 },
      { path: "/contact", views: 236 },
    ],
    products: [
      { id: 1, name: "Green velvet sofa", tag: "SOFA-001", views: 214 },
      { id: 6, name: "Live edge dining table", tag: "DINE-002", views: 168 },
      { id: 3, name: "Oak double bed", tag: "BED-001", views: 131 },
      { id: 8, name: "Blue armchair", tag: "CHAIR-002", views: 87 },
      { id: 5, name: "Solid wood dining set", tag: "DINE-001", views: 64 },
    ],
  };
}
