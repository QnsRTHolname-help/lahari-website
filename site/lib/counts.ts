import type { AdminStats, StatTotals } from "./admin/contract";

const FIXED_PAGES = ["/", "/interior", "/furniture", "/furniture/products", "/cart", "/services", "/contact"];
const TODAY = "date('now', '+330 minutes')"; // India is UTC+5:30

// Each query gives the item to count, or no row when the page or product is not a real, visible one.
// That keeps made-up requests from filling the table.
function itemQuery(db: D1Database, event: unknown, item: unknown): D1PreparedStatement | null {
  if (event === "visit" || event === "whatsapp_click") return db.prepare("SELECT '' AS item");
  if (typeof item !== "string" || item.length > 200) return null;

  if (event === "product_view" || event === "add_to_cart") {
    return db.prepare("SELECT CAST(id AS TEXT) AS item FROM products WHERE tag = ? AND visible = 1").bind(item);
  }
  if (event !== "page_view") return null;
  if (FIXED_PAGES.includes(item)) return db.prepare("SELECT ? AS item").bind(item);

  const [, kind, slug, tag, ...rest] = item.split("/");
  if (rest.length > 0 || !slug) return null;
  if (tag === undefined) {
    return db.prepare("SELECT ? AS item FROM categories WHERE kind = ? AND slug = ? AND visible = 1").bind(item, kind, slug);
  }
  if (kind !== "furniture" || tag !== tag.toLowerCase()) return null;
  return db
    .prepare(
      `SELECT ? AS item FROM products p JOIN categories c ON c.id = p.category_id
        WHERE c.slug = ? AND p.tag = ? AND c.visible = 1 AND p.visible = 1`,
    )
    .bind(item, slug, tag.toUpperCase());
}

// False when there is nothing by that name to count.
export async function countEvent(db: D1Database, event: unknown, item: unknown): Promise<boolean> {
  const found = await itemQuery(db, event, item)?.first<{ item: string }>();
  if (!found) return false;
  await db
    .prepare(
      `INSERT INTO daily_counts (day, event, item, total) VALUES (${TODAY}, ?, ?, 1)
       ON CONFLICT (day, event, item) DO UPDATE SET total = total + 1`,
    )
    .bind(event, found.item)
    .run();
  return true;
}

const SUMS = `COALESCE(SUM(total) FILTER (WHERE event = 'visit'), 0) AS visits,
  COALESCE(SUM(total) FILTER (WHERE event = 'page_view'), 0) AS pageViews,
  COALESCE(SUM(total) FILTER (WHERE event = 'add_to_cart'), 0) AS addToCart,
  COALESCE(SUM(total) FILTER (WHERE event = 'whatsapp_click'), 0) AS whatsappClicks`;
const LAST_30 = `day > date(${TODAY}, '-30 days')`;

function addUp(days: StatTotals[]): StatTotals {
  const sum = (key: keyof StatTotals) => days.reduce((total, day) => total + day[key], 0);
  return { visits: sum("visits"), pageViews: sum("pageViews"), addToCart: sum("addToCart"), whatsappClicks: sum("whatsappClicks") };
}

export async function readStats(db: D1Database): Promise<AdminStats> {
  const [dayRows, pageRows, productRows] = await db.batch([
    // All 30 days, oldest first, with zeros for the quiet ones.
    db.prepare(
      `WITH RECURSIVE dates (day) AS (
         SELECT date(${TODAY}, '-29 days') UNION ALL SELECT date(day, '+1 day') FROM dates WHERE day < ${TODAY})
       SELECT day, ${SUMS} FROM dates LEFT JOIN daily_counts USING (day) GROUP BY day ORDER BY day`,
    ),
    db.prepare(
      `SELECT item AS path, SUM(total) AS views FROM daily_counts
        WHERE event = 'page_view' AND ${LAST_30} GROUP BY item ORDER BY views DESC, item LIMIT 10`,
    ),
    db.prepare(
      `SELECT p.id, p.name, p.tag, SUM(d.total) AS views
         FROM daily_counts d JOIN products p ON p.id = CAST(d.item AS INTEGER)
        WHERE d.event = 'product_view' AND ${LAST_30} GROUP BY p.id ORDER BY views DESC, p.id LIMIT 10`,
    ),
  ]);
  const days = dayRows.results as AdminStats["days"];
  return {
    today: addUp(days.slice(-1)),
    last7: addUp(days.slice(-7)),
    last30: addUp(days),
    days,
    pages: pageRows.results as AdminStats["pages"],
    products: productRows.results as AdminStats["products"],
  };
}
