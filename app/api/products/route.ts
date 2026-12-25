import { handleRouteError, jsonResponse } from "@/lib/http/api";
import { listPublishedProducts } from "@/lib/repositories/catalog";

export const dynamic = "force-dynamic";

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim().slice(0, 100) || undefined;
    const cat = url.searchParams.get("cat")?.trim().slice(0, 80) || undefined;
    const sort = url.searchParams.get("sort")?.trim() || undefined;
    const page = parseOptionalNumber(url.searchParams.get("page"));
    const pageSize = parseOptionalNumber(url.searchParams.get("pageSize"));
    const minPrice = parseOptionalNumber(url.searchParams.get("min"));
    const maxPrice = parseOptionalNumber(url.searchParams.get("max"));

    const result = await listPublishedProducts({ q, cat, sort, page, pageSize, minPrice, maxPrice });
    return jsonResponse({ ok: true, ...result });
  } catch (error) {
    return handleRouteError(error, "products.GET");
  }
}
