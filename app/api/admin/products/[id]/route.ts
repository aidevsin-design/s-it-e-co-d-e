import { requireAdmin } from "@/lib/auth/guard";
import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { recordAudit } from "@/lib/repositories/audit";
import {
  CatalogWriteError,
  deleteProduct,
  getAdminProductById,
  updateProduct,
} from "@/lib/repositories/catalog";
import { firstZodMessage } from "@/lib/validation/auth";
import { productUpdateSchema } from "@/lib/validation/product";

export const dynamic = "force-dynamic";

const MAX_PRODUCT_BYTES = 120_000;

type RouteContext = { params: Promise<{ id: string }> };

async function resolveId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  try {
    return decodeURIComponent(id);
  } catch {
    return null;
  }
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const gate = await requireAdmin();
    if (gate.error) return gate.error;
    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه محصول معتبر نیست.");
    const product = await getAdminProductById(id);
    if (!product) return apiError(404, "محصول موردنظر پیدا نشد.");
    return jsonResponse({ ok: true, product });
  } catch (error) {
    return handleRouteError(error, "admin.products.GET[id]");
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const gate = await requireAdmin();
    if (gate.error) return gate.error;
    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه محصول معتبر نیست.");

    const raw = await readJsonBody(request, {
      maxBytes: MAX_PRODUCT_BYTES,
      errorMessage: "حجم داده‌های محصول بیش از حد مجاز است.",
    });
    const parsed = productUpdateSchema.safeParse(raw);
    if (!parsed.success) return apiError(400, firstZodMessage(parsed.error));
    if (parsed.data.id && parsed.data.id !== id) {
      return apiError(400, "شناسه محصول قابل تغییر نیست.");
    }

    let product;
    try {
      product = await updateProduct(id, parsed.data);
    } catch (error) {
      if (error instanceof CatalogWriteError) return apiError(error.status, error.message);
      throw error;
    }
    if (!product) return apiError(404, "محصول موردنظر پیدا نشد.");

    await recordAudit({
      actorId: gate.user.id,
      action: "product.update",
      entityType: "product",
      entityId: product.id,
      metadata: {
        name: product.name.fa,
        status: product.status,
        price: product.price,
        compareAt: product.compareAt,
      },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, product });
  } catch (error) {
    return handleRouteError(error, "admin.products.PUT[id]");
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const gate = await requireAdmin();
    if (gate.error) return gate.error;
    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه محصول معتبر نیست.");

    const current = await getAdminProductById(id);
    if (!current) return apiError(404, "محصول موردنظر پیدا نشد.");

    const deleted = await deleteProduct(id);
    if (!deleted) return apiError(404, "محصول موردنظر پیدا نشد.");

    await recordAudit({
      actorId: gate.user.id,
      action: "product.delete",
      entityType: "product",
      entityId: id,
      metadata: { name: current.name.fa, status: current.status },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, id });
  } catch (error) {
    return handleRouteError(error, "admin.products.DELETE[id]");
  }
}
