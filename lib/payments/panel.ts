import type { OrderStatus, PaymentAvailability, PaymentIntent, PaymentIntentStatus } from "@/lib/types";
import { PAYMENT_DISABLED_REASON } from "./provider";

const INTENT_STATUSES: ReadonlySet<string> = new Set<PaymentIntentStatus>([
  "pending",
  "paid",
  "failed",
  "cancelled",
]);

/** خلاصه امن آخرین تراکنش برای نمایش در صفحه سفارش؛ بدون آدرس درگاه، دلیل خطا و شناسه‌ها. */
export type PaymentPanelIntent = {
  status: PaymentIntentStatus;
  provider: string;
  amount: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
};

/** نمای امن پنل وضعیت پرداخت صفحه سفارش. */
export type PaymentPanelView = {
  availability: PaymentAvailability;
  latestIntent: PaymentPanelIntent | null;
  /** فقط وقتی سفارش در انتظار پرداخت و درگاه واقعاً فعال باشد. */
  canPay: boolean;
};

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function isoDate(value: unknown): string | null {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function sanitizeIntent(intent: PaymentIntent | null | undefined): PaymentPanelIntent | null {
  if (!intent) return null;
  const status = typeof intent.status === "string" && INTENT_STATUSES.has(intent.status) ? intent.status : null;
  const provider = cleanText(intent.provider, 40);
  const currency = cleanText(intent.currency, 10);
  const createdAt = isoDate(intent.createdAt);
  const amount = Number(intent.amount);
  if (!status || !provider || !currency || !createdAt || !Number.isFinite(amount) || amount < 0) {
    return null;
  }
  return {
    status,
    provider,
    amount: Math.round(amount),
    currency,
    createdAt,
    paidAt: status === "paid" ? isoDate(intent.paidAt) : null,
  };
}

/**
 * ساخت نمای امن پنل پرداخت از خروجی سرویس پرداخت.
 * `redirectUrl`، `failureReason`، شناسه کاربر، شناسه تراکنش و رویدادها هرگز وارد این نما نمی‌شوند.
 */
export function buildOrderPaymentPanelView(input: {
  orderStatus: OrderStatus;
  payment: PaymentAvailability;
  intent: PaymentIntent | null;
}): PaymentPanelView {
  const enabled = input.payment?.enabled === true;
  const provider = cleanText(input.payment?.provider, 40) ?? "disabled";
  const availability: PaymentAvailability = {
    enabled,
    provider,
    reason: enabled ? null : cleanText(input.payment?.reason, 80) ?? PAYMENT_DISABLED_REASON,
  };
  return {
    availability,
    latestIntent: sanitizeIntent(input.intent),
    canPay: enabled && input.orderStatus === "pending_payment",
  };
}
