import type { LocalizedText, Order, OrderCustomer, OrderItem, OrderStatus, PaymentIntent } from "@/lib/types";
import { getPaidPaymentIntentForOrder } from "@/lib/repositories/payments";
import { getOrderById, getOrderByIdForUser, getOrderCustomer } from "@/lib/repositories/orders";

/** سند سفارش: برای سفارش پرداخت‌شده «رسید پرداخت» و برای بقیه وضعیت‌ها «پیش‌فاکتور» است. */
export type InvoiceKind = "proforma" | "receipt";

export type InvoiceCustomer = {
  name: LocalizedText;
  email: string;
  phone: string;
};

/** فقط فیلدهای لازم برای نمایش در سند؛ آدرس بازگشت درگاه، دلیل خطا و شناسه رویدادها هرگز وارد سند نمی‌شوند. */
export type InvoicePayment = {
  provider: string;
  providerReference: string | null;
  amount: number;
  currency: string;
  paidAt: string | null;
};

export type OrderInvoice = {
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  kind: InvoiceKind;
  orderStatus: OrderStatus;
  orderCreatedAt: string;
  paidAt: string | null;
  currency: string;
  customer: InvoiceCustomer;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  notes: string | null;
  payment: InvoicePayment | null;
};

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function safeAmount(value: number): number {
  return Number.isFinite(value) ? Math.round(value) : 0;
}

/**
 * شماره سند فقط از شماره سفارش ساخته می‌شود تا در هر بار مشاهده/چاپ یکسان بماند.
 * الگوی استاندارد: `KD-001001` → `INV-001001`؛ برای ورودی نااستاندارد، نسخه پاک‌سازی‌شده و در نهایت `INV-UNASSIGNED`.
 */
export function formatInvoiceNumber(orderNumber: string): string {
  const raw = cleanText(orderNumber, 80);
  const standard = /^KD-(\d{1,12})$/i.exec(raw);
  if (standard) return `INV-${standard[1]}`;
  const fallback = raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 24);
  return fallback ? `INV-${fallback}` : "INV-UNASSIGNED";
}

/**
 * ساخت نمای صورتحساب از داده‌های واقعی سفارش.
 * - فقط سفارش `paid` رسید پرداخت است؛ سایر وضعیت‌ها پیش‌فاکتور هستند و اطلاعات پرداخت ندارند.
 * - اطلاعات پرداخت فقط وقتی می‌آید که تراکنش `paid` متعلق به همین سفارش باشد.
 * - از تراکنش فقط provider/providerReference/amount/currency/paidAt کپی می‌شود.
 */
export function buildOrderInvoice(input: {
  order: Order;
  customer: OrderCustomer;
  payment: PaymentIntent | null;
}): OrderInvoice {
  const { order, customer, payment } = input;
  const kind: InvoiceKind = order.status === "paid" ? "receipt" : "proforma";
  const paidIntent =
    kind === "receipt" && payment && payment.orderId === order.id && payment.status === "paid" ? payment : null;
  const invoicePayment: InvoicePayment | null = paidIntent
    ? {
        provider: cleanText(paidIntent.provider, 60) || "unknown",
        providerReference: cleanText(paidIntent.providerReference, 200) || null,
        amount: safeAmount(paidIntent.amount),
        currency: cleanText(paidIntent.currency, 10) || order.currency,
        paidAt: typeof paidIntent.paidAt === "string" ? paidIntent.paidAt : null,
      }
    : null;

  return {
    invoiceNumber: formatInvoiceNumber(order.orderNumber),
    orderId: order.id,
    orderNumber: cleanText(order.orderNumber, 80),
    kind,
    orderStatus: order.status,
    orderCreatedAt: order.createdAt,
    paidAt: invoicePayment?.paidAt ?? null,
    currency: cleanText(order.currency, 10) || "IRT",
    customer: {
      name: {
        fa: cleanText(customer.name.fa, 160),
        en: cleanText(customer.name.en, 160),
      },
      email: cleanText(customer.email, 200),
      phone: cleanText(customer.phone, 40),
    },
    items: order.items.map((item) => ({
      id: item.id,
      orderId: item.orderId,
      productId: item.productId,
      productName: {
        fa: item.productName.fa,
        en: item.productName.en || item.productName.fa,
      },
      unitPrice: safeAmount(item.unitPrice),
      quantity: Math.max(1, Math.round(item.quantity)),
      lineTotal: safeAmount(item.lineTotal),
      delivery: Array.isArray(item.delivery) ? item.delivery.filter((value): value is string => typeof value === "string") : [],
    })),
    subtotal: safeAmount(order.subtotal),
    discountTotal: safeAmount(order.discountTotal),
    total: safeAmount(order.total),
    notes: order.notes ? order.notes.slice(0, 1000) : null,
    payment: invoicePayment,
  };
}

/** صورتحساب سفارش فقط برای صاحب سفارش یا مدیر؛ برای بقیه null تا صفحه ۴۰۴ برگرداند. */
export async function getOrderInvoiceForActor(
  orderId: string,
  actor: { userId: string; admin: boolean },
): Promise<OrderInvoice | null> {
  if (!orderId || orderId.length > 120) return null;
  const order = actor.admin ? await getOrderById(orderId) : await getOrderByIdForUser(orderId, actor.userId);
  if (!order) return null;

  const [customer, payment] = await Promise.all([
    getOrderCustomer(order.id),
    order.status === "paid" ? getPaidPaymentIntentForOrder(order.id) : Promise.resolve(null),
  ]);
  if (!customer) return null;

  return buildOrderInvoice({ order, customer, payment });
}
