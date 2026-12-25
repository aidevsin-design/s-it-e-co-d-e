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
  createProduct,
  listAdminProducts,
  listPublishedCategories,
  listSellerOptions,
} from "@/lib/repositories/catalog";
import { firstZodMessage } from "@/lib/validation/auth";
import { productCreateSchema } from "@/lib/validation/product";

export const dynamic = "force-dynamic";

const MAX_PRODUCT_BYTES = 120_000;

export async function GET() {
  try {
    const gate = await requireAdmin();
    if (gate.error) return gate.error;
    const [products, categories, sellers] = await Promise.all([
      listAdminProducts(),
      listPublishedCategories(),
      listSellerOptions(),
    ]);
    return jsonResponse({ ok: true, products, categories, sellers });
  } catch (error) {
    return handleRouteError(error, "admin.products.GET");
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    const raw = await readJsonBody(request, {
      maxBytes: MAX_PRODUCT_BYTES,
      errorMessage: "حجم داده‌های محصول بیش از حد مجاز است.",
    });
    const parsed = productCreateSchema.safeParse(raw);
    if (!parsed.success) return apiError(400, firstZodMessage(parsed.error));

    let product;
    try {
      product = await createProduct(parsed.data, gate.user.id);
    } catch (error) {
      if (error instanceof CatalogWriteError) return apiError(error.status, error.message);
      throw error;
    }

    await recordAudit({
      actorId: gate.user.id,
      action: "product.create",
      entityType: "product",
      entityId: product.id,
      metadata: { name: product.name.fa, status: product.status, price: product.price },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, product }, { status: 201 });
  } catch (error) {
    return handleRouteError(error, "admin.products.POST");
  }
}
