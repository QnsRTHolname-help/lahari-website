import { MAX_LINES } from "./cart";

export type Product = {
  id: number;
  name: string;
  tag: string;
  description: string;
  price: number; // whole rupees
  photo: string;
  categorySlug: string;
  categoryName: string;
  isPlaceholder: boolean;
};

export type ProductDetail = Product & { photos: string[] };

type ProductRow = Omit<Product, "isPlaceholder"> & { is_placeholder: number };

const COLUMNS = `p.id, p.name, p.tag, p.description, p.price, p.photo, c.slug AS categorySlug, c.name AS categoryName,
  (p.is_placeholder = 1 OR p.photo LIKE 'stock-%') AS is_placeholder`;
const ON_SALE = "FROM products p JOIN categories c ON c.id = p.category_id WHERE p.visible = 1 AND c.visible = 1";

function toProduct({ is_placeholder, ...row }: ProductRow): Product {
  return { ...row, isPlaceholder: is_placeholder === 1 };
}

// Every visible product, or only those of one category.
export async function listProducts(db: D1Database, categorySlug: string | null = null): Promise<Product[]> {
  const { results } = await db
    .prepare(
      `SELECT ${COLUMNS} ${ON_SALE} AND (?1 IS NULL OR c.slug = ?1)
       ORDER BY c.sort_order, c.id, p.sort_order, p.id`,
    )
    .bind(categorySlug)
    .all<ProductRow>();
  return results.map(toProduct);
}

// One visible product with its gallery: the main photo first, then any extra ones.
export async function findProduct(db: D1Database, tag: string): Promise<ProductDetail | null> {
  const row = await db.prepare(`SELECT ${COLUMNS} ${ON_SALE} AND p.tag = ?`).bind(tag).first<ProductRow>();
  if (row === null) return null;
  const { results } = await db
    .prepare("SELECT photo FROM product_photos WHERE product_id = ? AND photo <> ? ORDER BY sort_order, photo")
    .bind(row.id, row.photo)
    .all<{ photo: string }>();
  return { ...toProduct(row), photos: [row.photo, ...results.map((extra) => extra.photo)] };
}

export async function listProductsById(db: D1Database, ids: number[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} ${ON_SALE} AND p.id IN (${ids.map(() => "?").join(", ")})`)
    .bind(...ids)
    .all<ProductRow>();
  return results.map(toProduct);
}

// Reads "1,2,3" from a request. Null when it is not a short list of product ids.
export function parseIds(text: string | null): number[] | null {
  if (text === null || !/^[1-9]\d{0,9}(,[1-9]\d{0,9})*$/.test(text)) return null;
  const ids = [...new Set(text.split(",").map(Number))];
  return ids.length <= MAX_LINES ? ids : null;
}
