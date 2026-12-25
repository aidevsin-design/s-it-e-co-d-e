import { getDb, isUniqueViolation } from "@/lib/db";
import { ICON_NAMES } from "@/lib/icons";
import type { IconName } from "@/lib/icons";
import {
  DELIVERY_KINDS,
  PRODUCT_BADGE_TONES,
  PRODUCT_SORTS,
  PRODUCT_STATUSES,
  PRODUCT_TINTS,
  PRODUCT_UNITS,
  buildProductSearchText,
  normalizeSearch,
  type CategoryInfo,
  type DeliveryKind,
  type Product,
  type ProductBadge,
  type ProductBadgeTone,
  type ProductSort,
  type ProductStatus,
  type ProductTint,
  type ProductUnit,
  type SellerOption,
} from "@/lib/products";
import type { LocalizedText } from "@/lib/types";
import type { ProductCreateInput, ProductUpdateInput } from "@/lib/validation/product";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export type { ProductSort };
export const PRODUCT_SORT_OPTIONS = PRODUCT_SORTS;

const VALID_SORTS = new Set<string>(PRODUCT_SORTS.map((item) => item.id));

export type ProductFilters = {
  q?: string;
  cat?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  minPrice?: number;
  maxPrice?: number;
};

export type ProductListResult = {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type CatalogSnapshot = {
  products: Product[];
  categories: CategoryInfo[];
};

type ProductRow = {
  id: string;
  category_id: string;
  seller_id: string;
  name_fa: string;
  name_en: string;
  tagline_fa: string;
  tagline_en: string;
  description_fa: string;
  description_en: string;
  price: string | number;
  compare_at_price: string | number | null;
  unit: string;
  delivery: unknown;
  badge_text_fa: string | null;
  badge_text_en: string | null;
  badge_tone: string | null;
  rating: string | number;
  sales_count: string | number;
  version: string;
  icon: string;
  tint: string;
  tags: unknown;
  features: unknown;
  featured: boolean | string;
  status: string;
  created_at: string | Date;
  updated_at: string | Date;
  seller_name_fa?: string | null;
  seller_name_en?: string | null;
};

type CategoryRow = {
  id: string;
  label_fa: string;
  label_en: string;
  short_label_fa: string;
  short_label_en: string;
  description_fa: string;
  description_en: string;
  icon: string;
  tint: string;
  count?: string | number;
};

const ICON_SET = new Set<string>(ICON_NAMES);

/* -------------------------------------------------------------------------- */
/*                                 Mapping                                    */
/* -------------------------------------------------------------------------- */

function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapLocalizedList(value: unknown): LocalizedText[] {
  return parseJsonArray(value)
    .map((item) => {
      if (typeof item !== "object" || item === null) return null;
      const obj = item as { fa?: unknown; en?: unknown };
      const fa = typeof obj.fa === "string" ? obj.fa.slice(0, 400) : "";
      const en = typeof obj.en === "string" ? obj.en.slice(0, 400) : "";
      if (!fa && !en) return null;
      return { fa: fa || en, en: en || fa };
    })
    .filter((item): item is LocalizedText => item !== null);
}

function mapDelivery(value: unknown): DeliveryKind[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) raw = value;
  else if (typeof value === "string") {
    const parsed = parseJsonArray(value);
    if (parsed.length > 0) raw = parsed;
    else {
      raw = value
        .replace(/^\{|\}$/g, "")
        .split(",")
        .map((part) => part.replace(/^"|"$/g, "").trim())
        .filter(Boolean);
    }
  }
  const valid = raw.filter((item): item is DeliveryKind =>
    typeof item === "string" && (DELIVERY_KINDS as string[]).includes(item),
  );
  return valid.length > 0 ? Array.from(new Set(valid)) : ["file"];
}

function asNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function mapProductRow(row: ProductRow): Product {
  const icon = ICON_SET.has(row.icon) ? (row.icon as IconName) : "Package";
  const tint = (PRODUCT_TINTS as string[]).includes(row.tint) ? (row.tint as ProductTint) : "emerald";
  const unit = (PRODUCT_UNITS as string[]).includes(row.unit) ? (row.unit as ProductUnit) : "one-time";
  const status = (PRODUCT_STATUSES as string[]).includes(row.status) ? (row.status as ProductStatus) : "draft";

  let badge: ProductBadge | null = null;
  if (row.badge_text_fa || row.badge_text_en) {
    const tone = row.badge_tone && (PRODUCT_BADGE_TONES as string[]).includes(row.badge_tone)
      ? (row.badge_tone as ProductBadgeTone)
      : "brand";
    badge = {
      text: { fa: row.badge_text_fa ?? row.badge_text_en ?? "", en: row.badge_text_en ?? row.badge_text_fa ?? "" },
      tone,
    };
  }

  const compareAtRaw = row.compare_at_price === null || row.compare_at_price === undefined ? null : asNumber(row.compare_at_price, 0);
  const price = asNumber(row.price, 0);

  const sellerName: LocalizedText | null =
    row.seller_name_fa || row.seller_name_en
      ? {
          fa: row.seller_name_fa ?? row.seller_name_en ?? "",
          en: row.seller_name_en ?? row.seller_name_fa ?? "",
        }
      : null;

  return {
    id: row.id,
    category: row.category_id,
    name: { fa: row.name_fa, en: row.name_en || row.name_fa },
    tagline: { fa: row.tagline_fa, en: row.tagline_en || row.tagline_fa },
    description: { fa: row.description_fa, en: row.description_en || row.description_fa },
    price,
    compareAt: compareAtRaw !== null && compareAtRaw > price ? compareAtRaw : null,
    unit,
    delivery: mapDelivery(row.delivery),
    badge,
    rating: Math.min(5, Math.max(0, asNumber(row.rating, 0))),
    sales: Math.max(0, Math.round(asNumber(row.sales_count, 0))),
    version: row.version,
    icon,
    tint,
    tags: mapLocalizedList(row.tags),
    features: mapLocalizedList(row.features),
    featured: row.featured === true || row.featured === "true" || row.featured === "t",
    status,
    sellerId: row.seller_id,
    sellerName,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export function mapCategoryRow(row: CategoryRow): CategoryInfo {
  const icon = ICON_SET.has(row.icon) ? (row.icon as IconName) : "Boxes";
  const tint = (PRODUCT_TINTS as string[]).includes(row.tint) ? (row.tint as ProductTint) : "emerald";
  return {
    key: row.id,
    label: { fa: row.label_fa, en: row.label_en || row.label_fa },
    shortLabel: { fa: row.short_label_fa, en: row.short_label_en || row.short_label_fa },
    description: { fa: row.description_fa, en: row.description_en || row.description_fa },
    icon,
    tint,
    count: Math.max(0, Math.round(asNumber(row.count ?? 0, 0))),
  };
}

/* -------------------------------------------------------------------------- */
/*                                  Queries                                   */
/* -------------------------------------------------------------------------- */

const PRODUCT_SELECT = `
  SELECT p.*, u.name_fa AS seller_name_fa, u.name_en AS seller_name_en
    FROM products p
    LEFT JOIN users u ON u.id = p.seller_id
`;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = Math.round(Number(value));
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function normalizeSort(sort: string | undefined): ProductSort {
  return sort && VALID_SORTS.has(sort) ? (sort as ProductSort) : "featured";
}

function orderByClause(sort: ProductSort): string {
  switch (sort) {
    case "newest":
      return "p.created_at DESC, p.id ASC";
    case "popular":
      return "p.sales_count DESC, p.created_at DESC, p.id ASC";
    case "rating":
      return "p.rating DESC, p.sales_count DESC, p.id ASC";
    case "price-asc":
      return "p.price ASC, p.id ASC";
    case "price-desc":
      return "p.price DESC, p.id ASC";
    case "featured":
    default:
      return "p.featured DESC, p.sales_count DESC, p.created_at DESC, p.id ASC";
  }
}

export async function listPublishedProducts(filters: ProductFilters = {}): Promise<ProductListResult> {
  const db = await getDb();
  const where: string[] = ["p.status = 'published'"];
  const params: unknown[] = [];

  const term = filters.q ? normalizeSearch(filters.q) : "";
  if (term) {
    params.push(`%${escapeLike(term)}%`);
    where.push(`p.search_text LIKE $${params.length} ESCAPE '\\'`);
  }
  if (filters.cat) {
    params.push(filters.cat);
    where.push(`p.category_id = $${params.length}`);
  }
  if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice) && filters.minPrice > 0) {
    params.push(Math.round(filters.minPrice));
    where.push(`p.price >= $${params.length}`);
  }
  if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    params.push(Math.round(filters.maxPrice));
    where.push(`p.price <= $${params.length}`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const pageSize = clampInt(filters.pageSize, 12, 1, 48);
  const sort = normalizeSort(filters.sort);

  const countResult = await db.query<{ total: string | number }>(
    `SELECT COUNT(*)::int AS total FROM products p ${whereSql}`,
    params,
  );
  const total = Math.max(0, Math.round(asNumber(countResult.rows[0]?.total, 0)));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = clampInt(filters.page, 1, 1, totalPages);

  params.push(pageSize, (page - 1) * pageSize);
  const limitPlaceholder = `$${params.length - 1}`;
  const offsetPlaceholder = `$${params.length}`;

  const result = await db.query<ProductRow>(
    `${PRODUCT_SELECT} ${whereSql} ORDER BY ${orderByClause(sort)} LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
    params,
  );

  return {
    items: result.rows.map(mapProductRow),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function getPublishedProductById(id: string): Promise<Product | null> {
  const db = await getDb();
  const result = await db.query<ProductRow>(
    `${PRODUCT_SELECT} WHERE p.id = $1 AND p.status = 'published' LIMIT 1`,
    [id],
  );
  const row = result.rows[0];
  return row ? mapProductRow(row) : null;
}

export async function listPublishedCategories(): Promise<CategoryInfo[]> {
  const db = await getDb();
  const result = await db.query<CategoryRow>(
    `SELECT c.*, COALESCE(pub.cnt, 0)::int AS count
       FROM categories c
       LEFT JOIN (
         SELECT category_id, COUNT(*) AS cnt
           FROM products
          WHERE status = 'published'
          GROUP BY category_id
       ) pub ON pub.category_id = c.id
      ORDER BY c.sort_order ASC, c.id ASC`,
  );
  return result.rows.map(mapCategoryRow);
}

export async function getPublishedCategoryByKey(key: string): Promise<CategoryInfo | null> {
  const categories = await listPublishedCategories();
  return categories.find((category) => category.key === key) ?? null;
}

/** داده لازم برای رندر اولیه فروشگاه در RootLayout (فقط محصولات منتشرشده). */
export async function getCatalogSnapshot(): Promise<CatalogSnapshot> {
  const [categories, productsResult] = await Promise.all([
    listPublishedCategories(),
    listPublishedProducts({ sort: "featured", pageSize: 48 }),
  ]);
  return { categories, products: productsResult.items };
}

/** برای هدر/فوتر و کنترل‌های سمت کلاینت: همه محصولات منتشرشده (حداکثر ۲۰۰ مورد). */
export async function listAllPublishedProductsForStorefront(): Promise<Product[]> {
  const db = await getDb();
  const result = await db.query<ProductRow>(
    `${PRODUCT_SELECT} WHERE p.status = 'published' ORDER BY p.featured DESC, p.sales_count DESC, p.created_at DESC, p.id ASC LIMIT 200`,
  );
  return result.rows.map(mapProductRow);
}

export async function getStorefrontSnapshot(): Promise<CatalogSnapshot> {
  const [categories, products] = await Promise.all([
    listPublishedCategories(),
    listAllPublishedProductsForStorefront(),
  ]);
  return { categories, products };
}

export async function listProductsByCategory(category: string, limit = 4): Promise<Product[]> {
  const result = await listPublishedProducts({ cat: category, sort: "featured", pageSize: Math.min(12, Math.max(limit, 1)) });
  return result.items;
}

/* -------------------------------------------------------------------------- */
/*                              Admin queries                                 */
/* -------------------------------------------------------------------------- */

export async function listAdminProducts(): Promise<Product[]> {
  const db = await getDb();
  const result = await db.query<ProductRow>(
    `${PRODUCT_SELECT} ORDER BY p.updated_at DESC, p.created_at DESC, p.id ASC`,
  );
  return result.rows.map(mapProductRow);
}

export async function getAdminProductById(id: string): Promise<Product | null> {
  const db = await getDb();
  const result = await db.query<ProductRow>(`${PRODUCT_SELECT} WHERE p.id = $1 LIMIT 1`, [id]);
  const row = result.rows[0];
  return row ? mapProductRow(row) : null;
}

export async function listSellerOptions(): Promise<SellerOption[]> {
  const db = await getDb();
  const result = await db.query<{
    id: string;
    name_fa: string;
    name_en: string;
    display_name_fa: string | null;
    display_name_en: string | null;
    seller_status: string | null;
  }>(
    `SELECT u.id, u.name_fa, u.name_en, sp.display_name_fa, sp.display_name_en, sp.status AS seller_status
       FROM users u
       LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE 'seller' = ANY(u.roles) OR sp.user_id IS NOT NULL
      ORDER BY u.name_fa ASC`,
  );
  return result.rows.map((row) => ({
    id: row.id,
    name: { fa: row.name_fa, en: row.name_en || row.name_fa },
    displayName:
      row.display_name_fa || row.display_name_en
        ? {
            fa: row.display_name_fa ?? row.display_name_en ?? "",
            en: row.display_name_en ?? row.display_name_fa ?? "",
          }
        : null,
    status: row.seller_status ?? "none",
  }));
}

async function getCategoryForWrite(categoryId: string): Promise<CategoryInfo> {
  const db = await getDb();
  const result = await db.query<CategoryRow>("SELECT * FROM categories WHERE id = $1 LIMIT 1", [categoryId]);
  const row = result.rows[0];
  if (!row) throw new CatalogWriteError("دسته‌بندی انتخاب‌شده وجود ندارد.", 400);
  return mapCategoryRow(row);
}

async function resolveSellerForWrite(sellerId: string | undefined, fallback: string): Promise<string> {
  const candidate = sellerId?.trim() || fallback;
  const db = await getDb();
  const result = await db.query<{ id: string }>(
    `SELECT u.id
       FROM users u
       LEFT JOIN seller_profiles sp ON sp.user_id = u.id
      WHERE u.id = $1 AND ('seller' = ANY(u.roles) OR sp.user_id IS NOT NULL)
      LIMIT 1`,
    [candidate],
  );
  if (result.rows.length === 0) {
    throw new CatalogWriteError("فروشنده انتخاب‌شده معتبر نیست.", 400);
  }
  return candidate;
}

export class CatalogWriteError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "CatalogWriteError";
    this.status = status;
  }
}

function normalizeLocalizedList(list: Array<{ fa: string; en: string }>): LocalizedText[] {
  return list
    .map((item) => {
      const fa = item.fa.trim();
      const en = item.en.trim();
      return { fa: fa || en, en: en || fa };
    })
    .filter((item) => item.fa.length > 0 || item.en.length > 0);
}

function buildSearchText(input: {
  name: LocalizedText;
  tagline: LocalizedText;
  category: CategoryInfo;
  tags: LocalizedText[];
  delivery: string[];
}): string {
  return buildProductSearchText({
    name: input.name,
    tagline: input.tagline,
    category: input.category,
    tags: input.tags,
    delivery: input.delivery as DeliveryKind[],
  });
}

export async function createProduct(input: ProductCreateInput, actorId: string): Promise<Product> {
  const db = await getDb();
  const existing = await db.query<{ id: string }>("SELECT id FROM products WHERE id = $1 LIMIT 1", [input.id]);
  if (existing.rows.length > 0) {
    throw new CatalogWriteError("محصولی با این شناسه از قبل وجود دارد. شناسه دیگری انتخاب کنید.", 409);
  }

  const category = await getCategoryForWrite(input.category);
  const sellerId = input.sellerId?.trim() ? await resolveSellerForWrite(input.sellerId, actorId) : actorId;
  const tags = normalizeLocalizedList(input.tags);
  const features = normalizeLocalizedList(input.features);
  const searchText = buildSearchText({
    name: input.name,
    tagline: input.tagline,
    category,
    tags,
    delivery: input.delivery,
  });

  try {
    await db.query(
      `INSERT INTO products (
         id, category_id, seller_id, name_fa, name_en, tagline_fa, tagline_en,
         description_fa, description_en, price, compare_at_price, unit, delivery,
         badge_text_fa, badge_text_en, badge_tone, rating, sales_count, version,
         icon, tint, tags, features, featured, status, search_text, created_by
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27
       )`,
      [
        input.id,
        input.category,
        sellerId,
        input.name.fa,
        input.name.en,
        input.tagline.fa,
        input.tagline.en,
        input.description.fa,
        input.description.en,
        input.price,
        input.compareAt,
        input.unit,
        input.delivery,
        input.badge?.text.fa ?? null,
        input.badge?.text.en ?? null,
        input.badge?.tone ?? null,
        input.rating,
        input.sales,
        input.version,
        input.icon,
        input.tint,
        JSON.stringify(tags),
        JSON.stringify(features),
        input.featured,
        input.status,
        searchText,
        actorId,
      ],
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new CatalogWriteError("محصولی با این شناسه از قبل وجود دارد. شناسه دیگری انتخاب کنید.", 409);
    }
    throw error;
  }

  const created = await getAdminProductById(input.id);
  if (!created) throw new Error("محصول ساخته شد اما خواندن آن ناموفق بود.");
  return created;
}

export async function updateProduct(id: string, input: ProductUpdateInput): Promise<Product | null> {
  const db = await getDb();
  const current = await getAdminProductById(id);
  if (!current) return null;

  const category = await getCategoryForWrite(input.category);
  const sellerId = input.sellerId ? await resolveSellerForWrite(input.sellerId, current.sellerId ?? "") : (current.sellerId ?? "");
  const tags = normalizeLocalizedList(input.tags);
  const features = normalizeLocalizedList(input.features);
  const searchText = buildSearchText({
    name: input.name,
    tagline: input.tagline,
    category,
    tags,
    delivery: input.delivery,
  });

  await db.query(
    `UPDATE products SET
       category_id = $2,
       seller_id = $3,
       name_fa = $4,
       name_en = $5,
       tagline_fa = $6,
       tagline_en = $7,
       description_fa = $8,
       description_en = $9,
       price = $10,
       compare_at_price = $11,
       unit = $12,
       delivery = $13,
       badge_text_fa = $14,
       badge_text_en = $15,
       badge_tone = $16,
       rating = $17,
       sales_count = $18,
       version = $19,
       icon = $20,
       tint = $21,
       tags = $22,
       features = $23,
       featured = $24,
       status = $25,
       search_text = $26,
       updated_at = NOW()
     WHERE id = $1`,
    [
      id,
      input.category,
      sellerId || null,
      input.name.fa,
      input.name.en,
      input.tagline.fa,
      input.tagline.en,
      input.description.fa,
      input.description.en,
      input.price,
      input.compareAt,
      input.unit,
      input.delivery,
      input.badge?.text.fa ?? null,
      input.badge?.text.en ?? null,
      input.badge?.tone ?? null,
      input.rating,
      input.sales,
      input.version,
      input.icon,
      input.tint,
      JSON.stringify(tags),
      JSON.stringify(features),
      input.featured,
      input.status,
      searchText,
    ],
  );

  return getAdminProductById(id);
}

export async function deleteProduct(id: string): Promise<boolean> {
  const db = await getDb();
  const result = await db.query("DELETE FROM products WHERE id = $1", [id]);
  return result.rowCount > 0;
}
