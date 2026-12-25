import { requireUser } from "@/lib/auth/guard";
import { isAdmin } from "@/lib/auth/users";
import { apiError, assertSameOrigin, getClientIp, handleRouteError, jsonResponse } from "@/lib/http/api";
import { getPaymentAvailability, getPaymentProvider, PaymentUnavailableError } from "@/lib/payments/provider";
import { getOrderPaymentView, startOrderPaymentForUser } from "@/lib/payments/service";
import { recordAudit } from "@/lib/repositories/audit";
import { PaymentWriteError } from "@/lib/repositories/payments";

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

/** وضعیت درگاه و آخرین تراکنش سفارش؛ برای صاحب سفارش یا مدیر. */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه سفارش معتبر نیست.");

    const view = await getOrderPaymentView(id, { userId: user.id, admin: isAdmin(user) });
    if (!view) return apiError(404, "سفارش مورد نظر پیدا نشد.");

    return jsonResponse({ ok: true, orderId: view.orderId, payment: view.payment, intent: view.intent });
  } catch (error) {
    return handleRouteError(error, "orders.payment.GET");
  }
}

/**
 * شروع پرداخت سفارش. تا وقتی درگاه واقعی فعال نشده، صادقانه 503 با کد PAYMENT_DISABLED
 * برمی‌گردد و هیچ تراکنش یا تغییر وضعیتی ثبت نمی‌شود.
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;

    assertSameOrigin(request);

    const id = await resolveId(context);
    if (!id) return apiError(400, "شناسه سفارش معتبر نیست.");

    const returnUrl = new URL(`/orders/${encodeURIComponent(id)}`, request.url).toString();
    const result = await startOrderPaymentForUser(id, user.id, {
      provider: getPaymentProvider(),
      returnUrl,
    });
    if (!result) return apiError(404, "سفارش مورد نظر پیدا نشد.");

    if (!result.reused) {
      await recordAudit({
        actorId: user.id,
        action: "payment.intent_created",
        entityType: "payment",
        entityId: result.intent.id,
        metadata: {
          orderId: result.order.id,
          orderNumber: result.order.orderNumber,
          provider: result.intent.provider,
          providerReference: result.intent.providerReference,
          amount: result.intent.amount,
          currency: result.intent.currency,
        },
        ip: getClientIp(request),
      });
    }

    return jsonResponse(
      { ok: true, intent: result.intent, redirectUrl: result.redirectUrl, reused: result.reused },
      { status: result.reused ? 200 : 201 },
    );
  } catch (error) {
    if (error instanceof PaymentUnavailableError) {
      return apiError(error.status, error.message, {
        code: error.code,
        payment: getPaymentAvailability(),
      });
    }
    if (error instanceof PaymentWriteError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    return handleRouteError(error, "orders.payment.POST");
  }
}
