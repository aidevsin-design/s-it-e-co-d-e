import { PRODUCT_SORTS } from "@/lib/products";

export type CatalogQueryState = {
  q: string;
  cat: string;
  sort: string;
  min: string;
  max: string;
};

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

const VALID_SORTS = new Set<string>(PRODUCT_SORTS.map((option) => option.id));
export const CATALOG_PAGE_SIZE = 12;

export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function cleanNumberParam(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return "";
  return String(Math.round(num));
}

export function parseCatalogQuery(searchParams: SearchParamsRecord) {
  const q = firstParam(searchParams.q).trim().slice(0, 100);
  const cat = firstParam(searchParams.cat).trim().slice(0, 80);
  const rawSort = firstParam(searchParams.sort).trim();
  const sort = VALID_SORTS.has(rawSort) ? rawSort : "featured";
  const min = cleanNumberParam(firstParam(searchParams.min));
  const max = cleanNumberParam(firstParam(searchParams.max));
  const rawPage = Number(firstParam(searchParams.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const minPrice = min ? Number(min) : undefined;
  const maxPrice = max ? Number(max) : undefined;

  const query: CatalogQueryState = { q, cat, sort, min, max };
  return {
    query,
    filters: {
      q: q || undefined,
      cat: cat || undefined,
      sort,
      page,
      pageSize: CATALOG_PAGE_SIZE,
      minPrice,
      maxPrice,
    },
  };
}
