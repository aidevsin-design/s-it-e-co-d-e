import { requireUser } from "@/lib/auth/guard";
import { apiError, assertSameOrigin, getClientIp, handleRouteError, jsonResponse } from "@/lib/http/api";
import { recordAudit } from "@/lib/repositories/audit";
import { cancelOrderForUser, OrderWriteError } from "@/lib/repositories/orders";

export const dynamic = "force-dynamic";

const MAX_ORDER_ID_LENGTH = 120;

type RouteContext = { params: Promise<{ id: string }> };

async function resolveId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  try {
    const decoded = decodeURIComponent(id);
    return decoded.length > 0 && decoded.length <= MAX_ORDER_ID_LENGTH ? decoded : null;
  } catch {
    return null;
  }
}

/**
 * لغو سفارش توسط صاحب سفارش؛ فقط برای سفارش خودش و فقط در وضعیت «در انتظار پرداخت».
 * سفارش پرداخت‌شده/لغوشده/ناموجود قابل لغو نیست و تراکنش‌های pending هم‌زمان لغو می‌شوند.
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;

    assertSameOrigin(request);

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه سفارش معتبر نیست.");

    let order;
    try {
      order = await cancelOrderForUser(id, user.id);
    } catch (err) {
      if (err instanceof OrderWriteError) return apiError(err.status, err.message);
      throw err;
    }
    if (!order) return apiError(404, "سفارش مورد نظر پیدا نشد.");

    await recordAudit({
      actorId: user.id,
      action: "order.cancel",
      entityType: "order",
      entityId: order.id,
      metadata: {
        orderNumber: order.orderNumber,
        previousStatus: "pending_payment",
        status: order.status,
        cancelledBy: "customer",
      },
      ip: getClientIp(request),
    });

    return jsonResponse({ ok: true, order });
  } catch (error) {
    return handleRouteError(error, "orders.cancel.POST");
  }
}
