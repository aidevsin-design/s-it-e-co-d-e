import { apiError, getClientIp, handleRouteError, jsonResponse, readRawBody } from "@/lib/http/api";
import {
  findPaymentProvider,
  PaymentUnavailableError,
  PaymentWebhookVerificationError,
} from "@/lib/payments/provider";
import { handlePaymentWebhook } from "@/lib/payments/service";
import { PaymentWriteError } from "@/lib/repositories/payments";

export const dynamic = "force-dynamic";

const MAX_WEBHOOK_BYTES = 64_000;
const PROVIDER_ID_PATTERN = /^[a-z0-9_-]{1,40}$/;

type RouteContext = { params: Promise<{ provider: string }> };

/**
 * دریافت webhook درگاه پرداخت (server-to-server؛ بدون نشست کاربر و بدون Origin).
 * امنیت این مسیر به تأیید امضای adapter روی بدنه خام و اعتبارسنجی رویداد وابسته است.
 * درگاه ناشناخته 404 و درگاه غیرفعال 503 می‌دهد و هیچ تغییری در سفارش ایجاد نمی‌شود.
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { provider: rawProvider } = await context.params;
    let providerId: string;
    try {
      providerId = decodeURIComponent(rawProvider).trim().toLowerCase();
    } catch {
      return apiError(404, "درگاه پرداخت پشتیبانی نمی‌شود.");
    }
    if (!PROVIDER_ID_PATTERN.test(providerId)) {
      return apiError(404, "درگاه پرداخت پشتیبانی نمی‌شود.");
    }

    const provider = findPaymentProvider(providerId);
    if (!provider) return apiError(404, "درگاه پرداخت پشتیبانی نمی‌شود.");
    if (!provider.enabled) {
      return apiError(503, "درگاه پرداخت هنوز فعال نشده است.", { code: "PAYMENT_DISABLED" });
    }

    const rawBody = await readRawBody(request, {
      maxBytes: MAX_WEBHOOK_BYTES,
      errorMessage: "حجم درخواست webhook بیش از حد مجاز است.",
    });

    const result = await handlePaymentWebhook(provider, {
      headers: request.headers,
      rawBody,
      requestUrl: request.url,
      ip: getClientIp(request),
    });

    return jsonResponse({
      ok: true,
      processed: result.processed,
      duplicate: result.duplicate,
      reason: result.reason,
    });
  } catch (error) {
    if (error instanceof PaymentUnavailableError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    if (error instanceof PaymentWebhookVerificationError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    if (error instanceof PaymentWriteError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    return handleRouteError(error, "payments.webhook");
  }
}
