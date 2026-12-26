import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { buildOrderInvoice, formatInvoiceNumber, getOrderInvoiceForActor } from "@/lib/orders/invoice";
import type { PaymentProvider, VerifiedPaymentEvent } from "@/lib/payments/provider";
import { handlePaymentWebhook, startOrderPaymentForUser } from "@/lib/payments/service";
import { cancelOrderAsAdmin, createOrderForUser, getOrderById, getOrderCustomer } from "@/lib/repositories/orders";
import { getPaidPaymentIntentForOrder } from "@/lib/repositories/payments";
import type { Order, OrderCustomer, PaymentIntent } from "@/lib/types";

const ORIGIN = "http://localhost:3000";

function sampleOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "ord-sample",
    orderNumber: "KD-000123",
    userId: "u-sara",
    status: "paid",
    currency: "IRT",
    subtotal: 2_500_000,
    discountTotal: 100_000,
    total: 2_400_000,
    notes: "یادداشت تست",
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:05:00.000Z",
    items: [
      {
        id: "oi-1",
        orderId: "ord-sample",
        productId: "digital-store-pro",
        productName: { fa: "اسکریپت فروشگاه دیجیتال کدرا", en: "Kodra Digital Store Script" },
        unitPrice: 2_500_000,
        quantity: 1,
        lineTotal: 2_500_000,
        delivery: ["file", "license"],
      },
    ],
    ...overrides,
  };
}

function sampleCustomer(overrides: Partial<OrderCustomer> = {}): OrderCustomer {
  return {
    id: "u-sara",
    name: { fa: "سارا محمدی", en: "Sara Mohammadi" },
    email: "sara.mohammadi@example.com",
    phone: "09123456789",
    ...overrides,
  };
}

function samplePaidIntent(overrides: Partial<PaymentIntent> = {}): PaymentIntent {
  return {
    id: "pay-1",
    orderId: "ord-sample",
    provider: "fake-gateway",
    providerReference: "ref-123",
    status: "paid",
    amount: 2_400_000,
    currency: "IRT",
    redirectUrl: "https://pay.example/secret-redirect",
    failureReason: "internal failure detail",
    createdAt: "2026-12-20T10:01:00.000Z",
    updatedAt: "2026-12-20T10:02:00.000Z",
    paidAt: "2026-12-20T10:02:00.000Z",
    ...overrides,
  };
}

type FakeProvider = PaymentProvider & {
  setNextEvent(event: VerifiedPaymentEvent | null): void;
};

function createFakeProvider(): FakeProvider {
  let counter = 0;
  let nextEvent: VerifiedPaymentEvent | null = null;
  return {
    id: "fake",
    enabled: true,
    reason: null,
    async createIntent() {
      counter += 1;
      const providerReference = `fake-ref-${counter}`;
      return {
        providerReference,
        redirectUrl: `https://pay.example/checkout/${providerReference}`,
      };
    },
    async verifyWebhook() {
      if (!nextEvent) throw new Error("no event configured");
      return nextEvent;
    },
    setNextEvent(event) {
      nextEvent = event;
    },
  };
}

async function sendEvent(provider: FakeProvider, event: VerifiedPaymentEvent) {
  provider.setNextEvent(event);
  return handlePaymentWebhook(provider, {
    headers: new Headers({ "content-type": "application/json" }),
    rawBody: JSON.stringify({ eventId: event.eventId }),
    requestUrl: `${ORIGIN}/api/payments/webhook/${provider.id}`,
  });
}

function paidEvent(providerId: string, intent: PaymentIntent, eventId: string): VerifiedPaymentEvent {
  return {
    provider: providerId,
    eventId,
    type: "payment.paid",
    providerReference: intent.providerReference ?? "",
    amount: intent.amount,
    currency: intent.currency,
  };
}

describe("formatInvoiceNumber", () => {
  it("از شماره استاندارد سفارش، شماره سند پایدار می‌سازد", () => {
    expect(formatInvoiceNumber("KD-001001")).toBe("INV-001001");
    expect(formatInvoiceNumber("  kd-42 ")).toBe("INV-42");
    expect(formatInvoiceNumber("KD-123456789012")).toBe("INV-123456789012");
  });

  it("برای ورودی نااستاندارد یا خالی شماره امن و قابل پیش‌بینی برمی‌گرداند", () => {
    expect(formatInvoiceNumber("")).toBe("INV-UNASSIGNED");
    expect(formatInvoiceNumber("   ")).toBe("INV-UNASSIGNED");
    expect(formatInvoiceNumber("###")).toBe("INV-UNASSIGNED");
    expect(formatInvoiceNumber("KD-<script>")).toBe("INV-KDSCRIPT");
    expect(formatInvoiceNumber("KD-000001-extra")).toBe("INV-KD000001EXTRA");
    // ورودی بسیار بلند طبق سقف fallback به ۲۴ نویسه الفبایی‌عددی محدود می‌شود.
    expect(formatInvoiceNumber(`KD-${"9".repeat(40)}`)).toBe(`INV-KD${"9".repeat(22)}`);
    expect(formatInvoiceNumber(`KD-${"9".repeat(40)}`)).toHaveLength(4 + 24);
  });
});

describe("buildOrderInvoice", () => {
  it("سفارش پرداخت‌شده با تراکنش paid رسید پرداخت است و فقط فیلدهای مجاز تراکنش را دارد", () => {
    const invoice = buildOrderInvoice({
      order: sampleOrder(),
      customer: sampleCustomer(),
      payment: samplePaidIntent(),
    });

    expect(invoice).toMatchObject({
      invoiceNumber: "INV-000123",
      orderId: "ord-sample",
      orderNumber: "KD-000123",
      kind: "receipt",
      orderStatus: "paid",
      orderCreatedAt: "2026-12-20T10:00:00.000Z",
      paidAt: "2026-12-20T10:02:00.000Z",
      currency: "IRT",
      subtotal: 2_500_000,
      discountTotal: 100_000,
      total: 2_400_000,
      notes: "یادداشت تست",
      payment: {
        provider: "fake-gateway",
        providerReference: "ref-123",
        amount: 2_400_000,
        currency: "IRT",
        paidAt: "2026-12-20T10:02:00.000Z",
      },
    });
    expect(invoice.items).toHaveLength(1);
    expect(invoice.items[0]).toMatchObject({
      productId: "digital-store-pro",
      quantity: 1,
      unitPrice: 2_500_000,
      lineTotal: 2_500_000,
      delivery: ["file", "license"],
    });
    expect(invoice.customer).toEqual({
      name: { fa: "سارا محمدی", en: "Sara Mohammadi" },
      email: "sara.mohammadi@example.com",
      phone: "09123456789",
    });
    // شناسه مشتری، آدرس بازگشت درگاه و دلیل خطا نباید وارد نمای سند شوند.
    expect("id" in invoice.customer).toBe(false);
    expect(Object.keys(invoice.payment ?? {})).toEqual([
      "provider",
      "providerReference",
      "amount",
      "currency",
      "paidAt",
    ]);
    const serialized = JSON.stringify(invoice);
    expect(serialized).not.toContain("secret-redirect");
    expect(serialized).not.toContain("internal failure detail");
    expect(serialized).not.toContain("pay.example");
  });

  it("وضعیت‌های غیر از paid همیشه پیش‌فاکتور بدون اطلاعات پرداخت هستند", () => {
    for (const status of ["pending_payment", "cancelled", "failed", "refunded"] as const) {
      const invoice = buildOrderInvoice({
        order: sampleOrder({ status }),
        customer: sampleCustomer(),
        payment: samplePaidIntent(),
      });
      expect(invoice.kind, status).toBe("proforma");
      expect(invoice.orderStatus).toBe(status);
      expect(invoice.payment, status).toBeNull();
      expect(invoice.paidAt, status).toBeNull();
    }
  });

  it("سفارش paid بدون تراکنش paid معتبر، رسید با اطلاعات پرداخت خالی می‌ماند", () => {
    const cases: Array<PaymentIntent | null> = [
      null,
      samplePaidIntent({ status: "failed", paidAt: null }),
      samplePaidIntent({ status: "pending", paidAt: null }),
      samplePaidIntent({ status: "cancelled", paidAt: null }),
      samplePaidIntent({ orderId: "ord-other" }),
    ];
    for (const payment of cases) {
      const invoice = buildOrderInvoice({ order: sampleOrder(), customer: sampleCustomer(), payment });
      expect(invoice.kind).toBe("receipt");
      expect(invoice.payment).toBeNull();
      expect(invoice.paidAt).toBeNull();
    }
  });

  it("متن‌های مشتری را پاک‌سازی و طول‌ها را محدود می‌کند", () => {
    const invoice = buildOrderInvoice({
      order: sampleOrder({ notes: "x".repeat(1500) }),
      customer: sampleCustomer({
        name: { fa: "  سارا محمدی  ", en: "   " },
        email: "  sara@example.com  ",
        phone: " 09120000000 ",
      }),
      payment: samplePaidIntent({ providerReference: "  ref-trim  " }),
    });
    expect(invoice.customer.name.fa).toBe("سارا محمدی");
    expect(invoice.customer.name.en).toBe("");
    expect(invoice.customer.email).toBe("sara@example.com");
    expect(invoice.customer.phone).toBe("09120000000");
    expect(invoice.payment?.providerReference).toBe("ref-trim");
    expect(invoice.notes).toHaveLength(1000);
  });
});

describe("صورتحساب سفارش روی پایگاه‌داده واقعی", () => {
  beforeAll(async () => {
    const db = await getDb();
    await seedDatabase(db);
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("اطلاعات مشتری از کاربر واقعی سفارش خوانده می‌شود و دسترسی غیرمالک بسته است", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [{ productId: "digital-store-pro", quantity: 1 }],
    });

    const customer = await getOrderCustomer(order.id);
    expect(customer).toMatchObject({
      id: "u-sara",
      email: "sara.mohammadi@example.com",
      phone: "09123456789",
      name: { fa: "سارا محمدی", en: "Sara Mohammadi" },
    });
    expect(await getOrderCustomer("ord-missing")).toBeNull();

    // مالک: پیش‌فاکتور (سفارش هنوز پرداخت نشده)
    const own = await getOrderInvoiceForActor(order.id, { userId: "u-sara", admin: false });
    expect(own).not.toBeNull();
    expect(own?.kind).toBe("proforma");
    expect(own?.invoiceNumber).toBe(order.orderNumber.replace(/^KD-/, "INV-"));
    expect(own?.payment).toBeNull();
    expect(own?.paidAt).toBeNull();
    expect(own?.customer.email).toBe("sara.mohammadi@example.com");
    expect(own?.items[0]?.productName.fa).toBe("اسکریپت فروشگاه دیجیتال کدرا");
    expect(own?.total).toBe(order.total);

    // کاربر دیگر (حتی فروشنده) و سفارش ناموجود: null
    expect(await getOrderInvoiceForActor(order.id, { userId: "u-arash", admin: false })).toBeNull();
    expect(await getOrderInvoiceForActor(order.id, { userId: "u-negar", admin: false })).toBeNull();
    expect(await getOrderInvoiceForActor("ord-missing", { userId: "u-sara", admin: false })).toBeNull();
    expect(await getOrderInvoiceForActor("ord-missing", { userId: "u-negar", admin: true })).toBeNull();
    expect(await getOrderInvoiceForActor("", { userId: "u-sara", admin: false })).toBeNull();

    // مدیر به سفارش هر کاربر دسترسی دارد
    const asAdmin = await getOrderInvoiceForActor(order.id, { userId: "u-negar", admin: true });
    expect(asAdmin?.orderId).toBe(order.id);
    expect(asAdmin?.invoiceNumber).toBe(own?.invoiceNumber);
  });

  it("پرداخت ناموفق سفارش را paid نمی‌کند؛ پس از پرداخت موفق رسید با تراکنش paid صادر می‌شود", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [{ productId: "digital-store-pro", quantity: 1 }],
    });
    const provider = createFakeProvider();

    // تلاش اول: تراکنش ناموفق
    const first = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    expect(first).not.toBeNull();
    const failed = await sendEvent(provider, {
      provider: provider.id,
      eventId: `evt-failed-${order.id}`,
      type: "payment.failed",
      providerReference: first!.intent.providerReference ?? "",
      amount: first!.intent.amount,
      currency: first!.intent.currency,
      failureReason: "موجودی کافی نیست",
    });
    expect(failed.processed).toBe(true);
    expect(failed.intent?.status).toBe("failed");
    expect((await getOrderById(order.id))?.status).toBe("pending_payment");
    expect(await getPaidPaymentIntentForOrder(order.id)).toBeNull();

    const stillProforma = await getOrderInvoiceForActor(order.id, { userId: "u-sara", admin: false });
    expect(stillProforma?.kind).toBe("proforma");
    expect(stillProforma?.payment).toBeNull();
    expect(JSON.stringify(stillProforma)).not.toContain("pay.example");

    // تلاش دوم: پرداخت موفق با تراکنش تازه
    const second = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    expect(second).not.toBeNull();
    expect(second!.intent.providerReference).not.toBe(first!.intent.providerReference);
    const paid = await sendEvent(provider, paidEvent(provider.id, second!.intent, `evt-paid-${order.id}`));
    expect(paid.processed).toBe(true);
    expect(paid.order?.status).toBe("paid");
    expect((await getOrderById(order.id))?.status).toBe("paid");

    const paidIntent = await getPaidPaymentIntentForOrder(order.id);
    expect(paidIntent).not.toBeNull();
    expect(paidIntent?.status).toBe("paid");
    expect(paidIntent?.provider).toBe("fake");
    expect(paidIntent?.providerReference).toBe(second!.intent.providerReference);
    expect(paidIntent?.paidAt).toBeTruthy();

    const receipt = await getOrderInvoiceForActor(order.id, { userId: "u-sara", admin: false });
    expect(receipt?.kind).toBe("receipt");
    expect(receipt?.orderStatus).toBe("paid");
    expect(receipt?.paidAt).toBe(paidIntent?.paidAt);
    expect(receipt?.payment).toEqual({
      provider: "fake",
      providerReference: paidIntent?.providerReference,
      amount: paidIntent?.amount,
      currency: paidIntent?.currency,
      paidAt: paidIntent?.paidAt,
    });
    const serialized = JSON.stringify(receipt);
    expect(serialized).not.toContain("pay.example");
    expect(serialized).not.toContain("موجودی کافی نیست");

    const adminReceipt = await getOrderInvoiceForActor(order.id, { userId: "u-negar", admin: true });
    expect(adminReceipt).toEqual(receipt);
    expect(await getOrderInvoiceForActor(order.id, { userId: "u-arash", admin: false })).toBeNull();
  });

  it("سفارش لغوشده پیش‌فاکتور است و سفارش paid بدون تراکنش، رسید بدون اطلاعات پرداخت دارد", async () => {
    const { order: cancelledOrder } = await createOrderForUser("u-sara", {
      items: [{ productId: "digital-store-pro", quantity: 1 }],
    });
    const cancelled = await cancelOrderAsAdmin(cancelledOrder.id);
    expect(cancelled?.status).toBe("cancelled");
    const cancelledInvoice = await getOrderInvoiceForActor(cancelledOrder.id, { userId: "u-sara", admin: false });
    expect(cancelledInvoice?.kind).toBe("proforma");
    expect(cancelledInvoice?.orderStatus).toBe("cancelled");
    expect(cancelledInvoice?.payment).toBeNull();

    // فقط به‌عنوان fixture تست: پرداخت‌شده‌کردن مستقیم سفارش بدون تراکنش درگاه
    const { order: paidWithoutIntent } = await createOrderForUser("u-sara", {
      items: [{ productId: "digital-store-pro", quantity: 1 }],
    });
    const db = await getDb();
    await db.query("UPDATE orders SET status = 'paid', updated_at = NOW() WHERE id = $1", [paidWithoutIntent.id]);

    const invoice = await getOrderInvoiceForActor(paidWithoutIntent.id, { userId: "u-sara", admin: false });
    expect(invoice?.kind).toBe("receipt");
    expect(invoice?.payment).toBeNull();
    expect(invoice?.paidAt).toBeNull();
    expect(await getPaidPaymentIntentForOrder(paidWithoutIntent.id)).toBeNull();
  });
});
