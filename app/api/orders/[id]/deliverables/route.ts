import { requireUser } from "@/lib/auth/guard";
import { isAdmin } from "@/lib/auth/users";
import { apiError, handleRouteError, jsonResponse } from "@/lib/http/api";
import { getOrderDeliverablesForActor } from "@/lib/deliverables/service";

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
 * فهرست تحویل‌های سفارش (فایل/لایسنس/سرویس) برای صاحب سفارش یا مدیر.
 * لینک دانلود فقط برای فایل‌های در دسترس و کلید لایسنس فقط برای موارد در دسترس برگردانده می‌شود.
 */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه سفارش معتبر نیست.");

    const result = await getOrderDeliverablesForActor(id, { userId: user.id, admin: isAdmin(user) });
    if (!result) return apiError(404, "سفارش مورد نظر پیدا نشد.");

    return jsonResponse({ ok: true, orderId: result.orderId, deliverables: result.deliverables });
  } catch (error) {
    return handleRouteError(error, "orders.deliverables.GET");
  }
}
