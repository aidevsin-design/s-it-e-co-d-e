import type { MessageKey } from "@/lib/i18n";
import type { Lang, OrderStatus } from "@/lib/types";

const ORDER_STATUS_KEYS: Record<OrderStatus, MessageKey> = {
  pending_payment: "orders.status.pendingPayment",
  paid: "orders.status.paid",
  cancelled: "orders.status.cancelled",
  failed: "orders.status.failed",
  refunded: "orders.status.refunded",
};

export function orderStatusKey(status: OrderStatus): MessageKey {
  return ORDER_STATUS_KEYS[status] ?? "orders.status.pendingPayment";
}

/** تاریخ سفارش با منطقه زمانی ثابت تا خروجی سرور و مرورگر یکسان باشد. */
export function formatOrderDate(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(date);
  } catch {
    return iso;
  }
}
