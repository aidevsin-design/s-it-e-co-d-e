import { apiError, handleRouteError, jsonResponse } from "@/lib/http/api";
import { getPublishedProductById } from "@/lib/repositories/catalog";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    let decoded: string;
    try {
      decoded = decodeURIComponent(id);
    } catch {
      return apiError(400, "شناسه محصول معتبر نیست.");
    }
    const product = await getPublishedProductById(decoded);
    if (!product) return apiError(404, "محصول موردنظر پیدا نشد یا منتشر نشده است.");
    return jsonResponse({ ok: true, product });
  } catch (error) {
    return handleRouteError(error, "products.GET[id]");
  }
}
