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
import { cancelOrderAsAdmin, OrderWriteError } from "@/lib/repositories/orders";
import { orderCancelSchema } from "@/lib/validation/order";

export const dynamic = "force-dynamic";

const MAX_ORDER_ACTION_BYTES = 2_000;

type RouteContext = { params: Promise<{ id: string }> };

async function resolveId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  try {
    return decodeURIComponent(id);
  } catch {
    return null;
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    assertSameOrigin(request);
    const gate = await requireAdmin();
    if (gate.error) return gate.error;

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه سفارش معتبر نیست.");

    const raw = await readJsonBody(request, {
      maxBytes: MAX_ORDER_ACTION_BYTES,
      errorMessage: "حجم داده‌های ارسالی بیش از حد مجاز است.",
    });
    const parsed = orderCancelSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, "در این مرحله فقط لغو سفارش (status: cancelled) پشتیبانی می‌شود.");
    }

    let order;
    try {
      order = await cancelOrderAsAdmin(id);
    } catch (error) {
      if (error instanceof OrderWriteError) return apiError(error.status, error.message);
      throw error;
    }
    if (!order) return apiError(404, "سفارش مورد نظر پیدا نشد.");

    await recordAudit({
      actorId: gate.user.id,
      action: "order.cancel",
      entityType: "order",
      entityId: order.id,
      metadata: {
        orderNumber: order.orderNumber,
        previousStatus: "pending_payment",
        status: order.status,
      },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, order });
  } catch (error) {
    return handleRouteError(error, "admin.orders.PATCH[id]");
  }
}
