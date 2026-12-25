import { createDeliverablesForOrder } from "@/lib/repositories/deliverables";
import { recordAudit } from "@/lib/repositories/audit";
import { getOrderById, getOrderByIdForUser } from "@/lib/repositories/orders";
import {
  applyPaymentEvent,
  createPaymentIntentRecord,
  getLatestPaymentIntentForOrder,
  getPendingPaymentIntentForOrder,
  PaymentWriteError,
  type ApplyPaymentEventResult,
} from "@/lib/repositories/payments";
import type { Order, PaymentAvailability, PaymentEventType, PaymentIntent } from "@/lib/types";
import {
  getPaymentAvailability,
  getPaymentProvider,
  PaymentUnavailableError,
  PaymentWebhookVerificationError,
  type CreatePaymentIntentOutput,
  type PaymentProvider,
  type VerifiedPaymentEvent,
} from "./provider";

const PAYMENT_EVENT_TYPES: ReadonlySet<string> = new Set<PaymentEventType>([
  "payment.paid",
  "payment.failed",
  "payment.cancelled",
]);

export type OrderPaymentView = {
  orderId: string;
  payment: PaymentAvailability;
  intent: PaymentIntent | null;
};

export type StartOrderPaymentResult = {
  order: Order;
  intent: PaymentIntent;
  redirectUrl: string;
  reused: boolean;
};

export type PaymentWebhookInput = {
  headers: Headers;
  rawBody: string;
  requestUrl: string;
  ip?: string | null;
};

/** آدرس بازگشت درگاه فقط http/https بدون اطلاعات ورود؛ جلوی javascript:/data: و open-redirect ناامن را می‌گیرد. */
export function isSafePaymentRedirectUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2_000) return false;
  try {
    const url = new URL(trimmed);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

export async function getOrderPaymentView(
  orderId: string,
  actor: { userId: string; admin: boolean },
  provider: PaymentProvider = getPaymentProvider(),
): Promise<OrderPaymentView | null> {
  const order = actor.admin ? await getOrderById(orderId) : await getOrderByIdForUser(orderId, actor.userId);
  if (!order) return null;
  const intent = await getLatestPaymentIntentForOrder(order.id);
  return { orderId: order.id, payment: getPaymentAvailability(provider), intent };
}

/**
 * شروع پرداخت برای سفارشِ متعلق به کاربر. اگر درگاه غیرفعال باشد (وضعیت پیش‌فرض فعلی)
 * هیچ تراکنشی ساخته نمی‌شود و PaymentUnavailableError (503) برگردانده می‌شود.
 */
export async function startOrderPaymentForUser(
  orderId: string,
  userId: string,
  options: { provider: PaymentProvider; returnUrl: string },
): Promise<StartOrderPaymentResult | null> {
  const { provider, returnUrl } = options;
  const order = await getOrderByIdForUser(orderId, userId);
  if (!order) return null;

  if (!provider.enabled) throw new PaymentUnavailableError();

  if (order.status !== "pending_payment") {
    throw new PaymentWriteError("این سفارش در وضعیت قابل پرداخت نیست.", 409, "ORDER_NOT_PAYABLE");
  }

  const existing = await getPendingPaymentIntentForOrder(order.id);
  if (existing) {
    if (existing.provider !== provider.id) {
      throw new PaymentWriteError(
        "برای این سفارش یک تراکنش پرداخت در انتظار با درگاه دیگری وجود دارد.",
        409,
        "PAYMENT_PROVIDER_CONFLICT",
      );
    }
    if (!isSafePaymentRedirectUrl(existing.redirectUrl)) {
      throw new PaymentWriteError("اطلاعات تراکنش در انتظار کامل نیست.", 409, "PAYMENT_INTENT_INCOMPLETE");
    }
    return { order, intent: existing, redirectUrl: existing.redirectUrl, reused: true };
  }

  let output: CreatePaymentIntentOutput;
  try {
    output = await provider.createIntent({
      order,
      returnUrl,
      idempotencyKey: `pay:${order.id}:${provider.id}`,
    });
  } catch (error) {
    if (error instanceof PaymentWriteError) throw error;
    console.error(`[payments] provider ${provider.id} createIntent failed`, error);
    throw new PaymentWriteError(
      "ارتباط با درگاه پرداخت ناموفق بود. لطفاً دوباره تلاش کنید.",
      502,
      "PAYMENT_PROVIDER_ERROR",
    );
  }

  const providerReference =
    typeof output?.providerReference === "string" ? output.providerReference.trim().slice(0, 200) : "";
  if (!providerReference || !isSafePaymentRedirectUrl(output?.redirectUrl)) {
    console.error(`[payments] provider ${provider.id} returned an invalid createIntent response`);
    throw new PaymentWriteError("پاسخ درگاه پرداخت معتبر نیست.", 502, "PAYMENT_PROVIDER_INVALID_RESPONSE");
  }

  const record = await createPaymentIntentRecord({
    orderId: order.id,
    provider: provider.id,
    providerReference,
    amount: order.total,
    currency: order.currency,
    redirectUrl: output.redirectUrl,
  });

  if (record.intent.provider !== provider.id) {
    throw new PaymentWriteError(
      "برای این سفارش یک تراکنش پرداخت در انتظار با درگاه دیگری وجود دارد.",
      409,
      "PAYMENT_PROVIDER_CONFLICT",
    );
  }
  if (!isSafePaymentRedirectUrl(record.intent.redirectUrl)) {
    throw new PaymentWriteError("اطلاعات تراکنش در انتظار کامل نیست.", 409, "PAYMENT_INTENT_INCOMPLETE");
  }

  return { order, intent: record.intent, redirectUrl: record.intent.redirectUrl, reused: record.reused };
}

function normalizedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

/** اعتبارسنجی خروجی adapter پیش از اثرگذاری روی دیتابیس. */
export function normalizeVerifiedPaymentEvent(provider: PaymentProvider, event: VerifiedPaymentEvent): VerifiedPaymentEvent {
  const invalid = () =>
    new PaymentWebhookVerificationError("رویداد پرداخت دریافتی معتبر نیست.", 400, "PAYMENT_EVENT_INVALID");

  if (!event || typeof event !== "object") throw invalid();

  const eventProvider = normalizedString(event.provider, 40);
  const eventId = normalizedString(event.eventId, 200);
  const providerReference = normalizedString(event.providerReference, 200);
  const currency = normalizedString(event.currency, 10);

  if (!eventProvider || eventProvider.toLowerCase() !== provider.id.toLowerCase()) throw invalid();
  if (!eventId || !providerReference || !currency) throw invalid();
  if (!PAYMENT_EVENT_TYPES.has(event.type)) throw invalid();
  if (!Number.isSafeInteger(event.amount) || event.amount < 0) throw invalid();

  let failureReason: string | null = null;
  if (event.failureReason !== undefined && event.failureReason !== null) {
    if (typeof event.failureReason !== "string") throw invalid();
    failureReason = event.failureReason.trim().slice(0, 500) || null;
  }

  const occurredAt = typeof event.occurredAt === "string" ? event.occurredAt.slice(0, 40) : undefined;
  return {
    provider: eventProvider,
    eventId,
    type: event.type,
    providerReference,
    amount: event.amount,
    currency,
    failureReason,
    occurredAt,
  };
}

/**
 * پردازش کامل webhook: تأیید امضا توسط adapter، اعتبارسنجی رویداد، اعمال idempotent روی DB
 * و ثبت Audit Log فقط برای رویداد تازه‌ای که واقعاً اعمال شده است.
 */
export async function handlePaymentWebhook(
  provider: PaymentProvider,
  input: PaymentWebhookInput,
): Promise<ApplyPaymentEventResult> {
  if (!provider.enabled) throw new PaymentUnavailableError();

  let verified: VerifiedPaymentEvent;
  try {
    verified = await provider.verifyWebhook({
      headers: input.headers,
      rawBody: input.rawBody,
      requestUrl: input.requestUrl,
    });
  } catch (error) {
    if (error instanceof PaymentUnavailableError || error instanceof PaymentWebhookVerificationError) throw error;
    console.error(`[payments] provider ${provider.id} webhook verification failed`, error);
    throw new PaymentWebhookVerificationError();
  }

  const event = normalizeVerifiedPaymentEvent(provider, verified);
  const result = await applyPaymentEvent(event);

  if (result.processed && result.intent && result.order) {
    if (event.type === "payment.paid") {
      try {
        // پس از پرداخت موفق، ردیف‌های تحویل (فایل/لایسنس/سرویس) در وضعیت «در انتظار» ساخته می‌شوند.
        await createDeliverablesForOrder(result.order.id);
      } catch (error) {
        console.error("[payments] failed to create deliverables for paid order", error);
      }
    }

    await recordAudit({
      actorId: null,
      action: event.type,
      entityType: "payment",
      entityId: result.intent.id,
      metadata: {
        provider: event.provider,
        eventId: event.eventId,
        providerReference: event.providerReference,
        intentId: result.intent.id,
        orderId: result.order.id,
        orderNumber: result.order.orderNumber,
        orderStatus: result.order.status,
        amount: result.intent.amount,
        currency: result.intent.currency,
      },
      ip: input.ip ?? null,
    });
  }

  return result;
}
