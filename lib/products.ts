import type { IconName } from "./icons";
import type { CurrencyConfig, Lang, LocalizedText } from "./types";
import { pick } from "./utils";

/** دسته‌بندی‌ها در پایگاه‌داده تعریف می‌شوند؛ این نوع فقط کلید متنی آن‌هاست. */
export type CategoryKey = string;
export type DeliveryKind = "file" | "license" | "service";
export type ProductTint = "emerald" | "sky" | "amber" | "coral" | "slate";
export type ProductBadgeTone = "accent" | "brand" | "danger" | "neutral";
export type ProductUnit = "one-time" | "monthly";
export type ProductStatus = "draft" | "published" | "archived";

export const DELIVERY_KINDS: DeliveryKind[] = ["file", "license", "service"];
export const PRODUCT_TINTS: ProductTint[] = ["emerald", "sky", "amber", "coral", "slate"];
export const PRODUCT_BADGE_TONES: ProductBadgeTone[] = ["accent", "brand", "danger", "neutral"];
export const PRODUCT_UNITS: ProductUnit[] = ["one-time", "monthly"];
export const PRODUCT_STATUSES: ProductStatus[] = ["draft", "published", "archived"];

export type ProductSort = "featured" | "newest" | "popular" | "rating" | "price-asc" | "price-desc";

export const PRODUCT_SORTS: Array<{ id: ProductSort; label: string }> = [
  { id: "featured", label: "منتخب کدرا" },
  { id: "newest", label: "جدیدترین" },
  { id: "popular", label: "پرفروش‌ترین" },
  { id: "rating", label: "بیشترین امتیاز" },
  { id: "price-asc", label: "ارزان‌ترین" },
  { id: "price-desc", label: "گران‌ترین" },
];

export type ProductBadge = {
  text: LocalizedText;
  tone: ProductBadgeTone;
};

export type Product = {
  id: string;
  category: CategoryKey;
  name: LocalizedText;
  tagline: LocalizedText;
  description: LocalizedText;
  price: number;
  compareAt: number | null;
  unit: ProductUnit;
  delivery: DeliveryKind[];
  badge: ProductBadge | null;
  rating: number;
  sales: number;
  version: string;
  icon: IconName;
  tint: ProductTint;
  tags: LocalizedText[];
  features: LocalizedText[];
  featured: boolean;
  /** فقط در خروجی مدیریتی/دیتابیس پر می‌شود. */
  status?: ProductStatus;
  sellerId?: string;
  sellerName?: LocalizedText | null;
  createdAt?: string;
  updatedAt?: string;
};

export type SellerOption = {
  id: string;
  name: LocalizedText;
  displayName: LocalizedText | null;
  status: string;
};

export type CategoryInfo = {
  key: CategoryKey;
  label: LocalizedText;
  shortLabel: LocalizedText;
  description: LocalizedText;
  icon: IconName;
  tint: ProductTint;
  count: number;
  meta?: LocalizedText;
};

export function categoryMapOf(categories: CategoryInfo[]): Record<string, CategoryInfo> {
  return Object.fromEntries(categories.map((category) => [category.key, category]));
}

export function getCategoryInfo(categories: CategoryInfo[], key: string): CategoryInfo | undefined {
  return categories.find((category) => category.key === key);
}

/* --------------------------------- قیمت --------------------------------- */

export function getCurrency(currencies: CurrencyConfig[], code: string): CurrencyConfig | undefined {
  return currencies.find((c) => c.code === code) ?? currencies.find((c) => c.enabled);
}

export function formatPrice(toman: number, currency: CurrencyConfig | undefined, lang: Lang): string {
  const cur = currency ?? {
    code: "IRT",
    label: { fa: "تومان", en: "Toman" },
    symbol: { fa: "تومان", en: "Toman" },
    rate: 1,
    enabled: true,
  };
  const value = toman * (Number.isFinite(cur.rate) ? cur.rate : 1);
  const needsFraction = Math.abs(value) < 1000 && !Number.isInteger(value);
  const digits = needsFraction ? 2 : 0;
  const formatted = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: true,
  }).format(value);
  return `${formatted} ${pick(cur.symbol, lang)}`;
}

export function productUnitLabel(product: Pick<Product, "unit">, lang: Lang): string {
  if (lang === "fa") return product.unit === "monthly" ? "ماهانه" : "یک‌بار";
  return product.unit === "monthly" ? "Monthly" : "One-time";
}

export function formatSalesCount(sales: number, lang: Lang): string {
  if (sales >= 1000) {
    const value = sales / 1000;
    const formatted = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", {
      maximumFractionDigits: 1,
    }).format(value);
    return lang === "fa" ? `${formatted} هزار` : `${formatted}k`;
  }
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(sales);
}

/* -------------------------------- جستجو -------------------------------- */

/** نرمال‌سازی برای جستجوی فارسی: ی/ک عربی، نیم‌فاصله و فاصله‌ها. */
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ۀة]/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/[\u200c\u200f\u200e]/g, "")
    .replace(/[\s\-_.,،؛:]+/g, "");
}

/**
 * ساخت رشته جستجوی نرمال‌شده محصول برای ذخیره در ستون search_text.
 * در سمت سرور همین متن با normalizeSearch(query) به صورت LIKE جستجو می‌شود.
 */
export function buildProductSearchText(input: {
  name: LocalizedText;
  tagline: LocalizedText;
  category?: CategoryInfo | null;
  tags: LocalizedText[];
  delivery: DeliveryKind[];
}): string {
  const parts = [
    input.name.fa,
    input.name.en,
    input.tagline.fa,
    input.tagline.en,
    input.category?.label.fa ?? "",
    input.category?.label.en ?? "",
    input.category?.shortLabel.fa ?? "",
    input.category?.shortLabel.en ?? "",
    ...input.tags.flatMap((tag) => [tag.fa, tag.en]),
    ...input.delivery,
  ];
  return parts.map((part) => normalizeSearch(part)).filter(Boolean).join("|");
}

/** جستجوی سمت کلاینت روی محصولات بارگذاری‌شده (برای SearchOverlay). */
export function searchProducts(
  products: Product[],
  categories: CategoryInfo[],
  query: string,
  lang: Lang,
): Product[] {
  const q = normalizeSearch(query.trim());
  if (!q) return [];
  const catMap = categoryMapOf(categories);
  const scored = products
    .map((product) => {
      const category = catMap[product.category];
      const haystack = [
        product.name.fa,
        product.name.en,
        product.tagline.fa,
        product.tagline.en,
        product.description.fa,
        product.description.en,
        category?.label.fa ?? "",
        category?.label.en ?? "",
        category?.shortLabel.fa ?? "",
        category?.shortLabel.en ?? "",
        ...product.tags.flatMap((t) => [t.fa, t.en]),
        ...product.delivery.map((d) => d),
      ]
        .map(normalizeSearch)
        .join("|");
      let score = 0;
      if (normalizeSearch(pick(product.name, lang)).startsWith(q)) score += 12;
      else if (normalizeSearch(product.name.fa).startsWith(q) || normalizeSearch(product.name.en).startsWith(q))
        score += 9;
      if (normalizeSearch(pick(product.name, lang)).includes(q)) score += 6;
      if (haystack.includes(q)) score += 3;
      return { product, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.product.sales - a.product.sales);
  return scored.map((item) => item.product);
}

export function getDeliveryLabels(product: Product, lang: Lang): string[] {
  const map: Record<DeliveryKind, string> = {
    file: lang === "fa" ? "فایل" : "Files",
    license: lang === "fa" ? "لایسنس" : "License",
    service: lang === "fa" ? "سرویس فعال" : "Live service",
  };
  return product.delivery.map((d) => map[d]);
}

export function productPath(id: string): string {
  return `/products/${encodeURIComponent(id)}`;
}
