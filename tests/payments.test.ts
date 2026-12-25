import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextResponse } from "next/server";

const sessionJar = vi.hoisted(() => {
  const values = new Map<string, string>();
  return {
    values,
    store: {
      get: (name: string) => (values.has(name) ? { name, value: values.get(name)! } : undefined),
      set: (name: string, value: string) => {
        values.set(name, value);
      },
      delete: (name: string) => {
        values.delete(name);
      },
    },
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => sessionJar.store,
}));

import { POST as loginPOST } from "@/app/api/auth/login/route";
import {
  GET as paymentGET,
  POST as paymentPOST,
} from "@/app/api/orders/[id]/payment/route";
import { POST as webhookPOST } from "@/app/api/payments/webhook/[provider]/route";
import { SESSION_COOKIE } from "@/lib/auth/users";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import {
  findPaymentProvider,
  getPaymentAvailability,
  getPaymentProvider,
  PAYMENT_DISABLED_REASON,
  PaymentUnavailableError,
  PaymentWebhookVerificationError,
  type PaymentProvider,
  type VerifiedPaymentEvent,
} from "@/lib/payments/provider";
import {
  getOrderPaymentView,
  handlePaymentWebhook,
  isSafePaymentRedirectUrl,
  normalizeVerifiedPaymentEvent,
  startOrderPaymentForUser,
} from "@/lib/payments/service";
import { cancelOrderAsAdmin, createOrderForUser, getOrderById, getOrderByIdForUser } from "@/lib/repositories/orders";
import { getLatestPaymentIntentForOrder, getPendingPaymentIntentForOrder } from "@/lib/repositories/payments";
import type { Order } from "@/lib/types";

const ORIGIN = "http://localhost:3000";
const BUYER = { identifier: "sara.mohammadi@example.com", password: "KodraBuyer!1405" };
const ADMIN = { identifier: "negar@kodra.ir", password: "KodraAdmin!1405" };
const SELLER = { identifier: "arash@devstudio.ir", password: "KodraSeller!1405" };

function makeRequest(
  path: string,
  options: { method?: string; body?: unknown; origin?: string | null; headers?: Record<string, string> } = {},
): Request {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  const rawBody = options.body !== undefined ? JSON.stringify(options.body) : undefined;
  if (rawBody !== undefined && !headers["content-type"]) headers["content-type"] = "application/json";
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  headers["x-forwarded-host"] = "localhost:3000";
  return new Request(`${ORIGIN}${path}`, {
    method: options.method ?? (rawBody === undefined ? "GET" : "POST"),
    headers,
    body: rawBody,
  });
}

function absorbSessionCookie(response: NextResponse): void {
  const cookie = response.cookies.get(SESSION_COOKIE);
  if (!cookie) return;
  if (cookie.value) sessionJar.values.set(SESSION_COOKIE, cookie.value);
  else sessionJar.values.delete(SESSION_COOKIE);
}

async function loginAs(identifier: string, password: string): Promise<void> {
  sessionJar.values.clear();
  const response = await loginPOST(makeRequest("/api/auth/login", { body: { identifier, password, remember: false } }));
  absorbSessionCookie(response);
  expect(response.status).toBe(200);
}

async function makeOrder(userId = "u-sara"): Promise<Order> {
  const { order } = await createOrderForUser(userId, {
    items: [{ productId: "seo-api", quantity: 1 }],
  });
  return order;
}

async function countRows(sql: string, params: unknown[]): Promise<number> {
  const db = await getDb();
  const result = await db.query<{ count: string | number }>(sql, params);
  return Number(result.rows[0]?.count ?? 0);
}

async function countAudit(action: string, entityId: string): Promise<number> {
  return countRows(
    "SELECT COUNT(*)::int AS count FROM audit_logs WHERE action = $1 AND entity_id = $2",
    [action, entityId],
  );
}

type FakeProvider = PaymentProvider & {
  createCalls: number;
  verifyCalls: number;
  setNextEvent(event: VerifiedPaymentEvent | null): void;
};

function createFakeProvider(id = "fake"): FakeProvider {
  let counter = 0;
  let nextEvent: VerifiedPaymentEvent | null = null;
  const provider: FakeProvider = {
    id,
    enabled: true,
    reason: null,
    createCalls: 0,
    verifyCalls: 0,
    async createIntent(input) {
      provider.createCalls += 1;
      counter += 1;
      const providerReference = `${id}-ref-${counter}-${input.order.id.slice(-8)}`;
      return {
        providerReference,
        redirectUrl: `https://pay.example/checkout/${encodeURIComponent(providerReference)}`,
      };
    },
    async verifyWebhook(input) {
      provider.verifyCalls += 1;
      if (input.headers.get("x-fake-signature") !== "valid-signature") {
        throw new PaymentWebhookVerificationError("امضای درگاه تست نامعتبر است.");
      }
      if (!nextEvent) throw new PaymentWebhookVerificationError("رویدادی برای تست تنظیم نشده است.");
      return nextEvent;
    },
    setNextEvent(event) {
      nextEvent = event;
    },
  };
  return provider;
}

async function sendWebhook(
  provider: FakeProvider,
  event: VerifiedPaymentEvent,
  options: { signature?: string } = {},
) {
  provider.setNextEvent(event);
  const headers = new Headers({
    "content-type": "application/json",
    "x-fake-signature": options.signature ?? "valid-signature",
  });
  return handlePaymentWebhook(provider, {
    headers,
    rawBody: JSON.stringify({ eventId: event.eventId }),
    requestUrl: `${ORIGIN}/api/payments/webhook/${provider.id}`,
    ip: "203.0.113.10",
  });
}

function paidEvent(providerId: string, intent: { providerReference: string | null; amount: number; currency: string }, eventId: string): VerifiedPaymentEvent {
  return {
    provider: providerId,
    eventId,
    type: "payment.paid",
    providerReference: intent.providerReference ?? "",
    amount: intent.amount,
    currency: intent.currency,
  };
}

beforeAll(async () => {
  const db = await getDb();
  await seedDatabase(db);
});

beforeEach(() => {
  sessionJar.values.clear();
});

afterAll(async () => {
  await resetDbForTests();
});

describe("payment provider (disabled by default)", () => {
  it("درگاه پیش‌فرض غیرفعال است و تنظیم ناشناخته هم آن را فعال نمی‌کند", () => {
    const provider = getPaymentProvider();
    expect(provider.id).toBe("disabled");
    expect(provider.enabled).toBe(false);
    expect(getPaymentAvailability(provider)).toEqual({
      enabled: false,
      provider: "disabled",
      reason: PAYMENT_DISABLED_REASON,
    });
    expect(findPaymentProvider("disabled")?.enabled).toBe(false);
    expect(findPaymentProvider("no-such-provider")).toBeNull();

    const previous = process.env.PAYMENT_PROVIDER;
    try {
      process.env.PAYMENT_PROVIDER = "not-configured-yet";
      const fallback = getPaymentProvider();
      expect(fallback.id).toBe("disabled");
      expect(fallback.enabled).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.PAYMENT_PROVIDER;
      else process.env.PAYMENT_PROVIDER = previous;
    }
  });

  it("adapter غیرفعال هیچ تراکنشی نمی‌سازد و آدرس بازگشت ناامن پذیرفته نمی‌شود", async () => {
    const provider = getPaymentProvider();
    await expect(
      provider.createIntent({
        order: { id: "ord-x", total: 1000, currency: "IRT" } as Order,
        returnUrl: `${ORIGIN}/orders/ord-x`,
        idempotencyKey: "pay:ord-x:disabled",
      }),
    ).rejects.toBeInstanceOf(PaymentUnavailableError);

    expect(isSafePaymentRedirectUrl("https://pay.example/start/abc")).toBe(true);
    expect(isSafePaymentRedirectUrl("http://localhost:8080/pay")).toBe(true);
    expect(isSafePaymentRedirectUrl("javascript:alert(1)")).toBe(false);
    expect(isSafePaymentRedirectUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafePaymentRedirectUrl("https://user:pass@pay.example/start")).toBe(false);
    expect(isSafePaymentRedirectUrl("not a url")).toBe(false);
  });

  it("API وضعیت/شروع پرداخت بدون درگاه فعال صادقانه پاسخ می‌دهد و هیچ تراکنشی ثبت نمی‌کند", async () => {
    const order = await makeOrder("u-sara");
    const context = { params: Promise.resolve({ id: order.id }) };

    const anonGet = await paymentGET(makeRequest(`/api/orders/${order.id}/payment`), context);
    expect(anonGet.status).toBe(401);
    const anonPost = await paymentPOST(
      makeRequest(`/api/orders/${order.id}/payment`, { method: "POST" }),
      context,
    );
    expect(anonPost.status).toBe(401);

    await loginAs(BUYER.identifier, BUYER.password);
    const ownGet = await paymentGET(makeRequest(`/api/orders/${order.id}/payment`), context);
    expect(ownGet.status).toBe(200);
    const ownGetBody = await ownGet.json();
    expect(ownGetBody).toMatchObject({
      ok: true,
      orderId: order.id,
      payment: { enabled: false, provider: "disabled", reason: PAYMENT_DISABLED_REASON },
      intent: null,
    });

    const badOrigin = await paymentPOST(
      makeRequest(`/api/orders/${order.id}/payment`, { method: "POST", origin: "http://evil.example" }),
      context,
    );
    expect(badOrigin.status).toBe(403);

    const start = await paymentPOST(
      makeRequest(`/api/orders/${order.id}/payment`, { method: "POST" }),
      context,
    );
    expect(start.status).toBe(503);
    const startBody = await start.json();
    expect(startBody.ok).toBe(false);
    expect(startBody.code).toBe("PAYMENT_DISABLED");
    expect(startBody.payment).toEqual({
      enabled: false,
      provider: "disabled",
      reason: PAYMENT_DISABLED_REASON,
    });

    const stored = await getOrderById(order.id);
    expect(stored?.status).toBe("pending_payment");
    expect(await getLatestPaymentIntentForOrder(order.id)).toBeNull();
    expect(
      await countRows(
        "SELECT COUNT(*)::int AS count FROM audit_logs WHERE action LIKE 'payment.%' AND metadata->>'orderId' = $1",
        [order.id],
      ),
    ).toBe(0);

    // فروشنده مالک این سفارش نیست
    await loginAs(SELLER.identifier, SELLER.password);
    expect((await paymentGET(makeRequest(`/api/orders/${order.id}/payment`), context)).status).toBe(404);
    expect(
      (await paymentPOST(makeRequest(`/api/orders/${order.id}/payment`, { method: "POST" }), context)).status,
    ).toBe(404);

    // مدیر می‌تواند وضعیت پرداخت سفارش را ببیند (ولی شروع پرداخت فقط برای صاحب سفارش است)
    await loginAs(ADMIN.identifier, ADMIN.password);
    const adminGet = await paymentGET(makeRequest(`/api/orders/${order.id}/payment`), context);
    expect(adminGet.status).toBe(200);
    const adminGetBody = await adminGet.json();
    expect(adminGetBody.payment.enabled).toBe(false);
    expect(adminGetBody.intent).toBeNull();
    const adminPost = await paymentPOST(
      makeRequest(`/api/orders/${order.id}/payment`, { method: "POST" }),
      context,
    );
    expect(adminPost.status).toBe(404);
  });

  it("webhook درگاه غیرفعال 503 و درگاه ناشناخته یا شناسه نامعتبر 404 می‌دهد", async () => {
    const disabled = await webhookPOST(
      makeRequest("/api/payments/webhook/disabled", { method: "POST", body: { event: "test" } }),
      { params: Promise.resolve({ provider: "disabled" }) },
    );
    expect(disabled.status).toBe(503);
    const disabledBody = await disabled.json();
    expect(disabledBody.code).toBe("PAYMENT_DISABLED");

    const upperCase = await webhookPOST(
      makeRequest("/api/payments/webhook/Disabled", { method: "POST", body: { event: "test" } }),
      { params: Promise.resolve({ provider: "Disabled" }) },
    );
    expect(upperCase.status).toBe(503);

    const unknown = await webhookPOST(
      makeRequest("/api/payments/webhook/unknown", { method: "POST", body: {} }),
      { params: Promise.resolve({ provider: "unknown" }) },
    );
    expect(unknown.status).toBe(404);

    const invalidId = await webhookPOST(
      makeRequest("/api/payments/webhook/bad%20id", { method: "POST", body: {} }),
      { params: Promise.resolve({ provider: "bad id" }) },
    );
    expect(invalidId.status).toBe(404);

    expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_events", [])).toBe(0);
  });

  it("سرویس شروع پرداخت با provider غیرفعال نیز تراکنشی نمی‌سازد", async () => {
    const order = await makeOrder("u-sara");
    await expect(
      startOrderPaymentForUser(order.id, "u-sara", {
        provider: getPaymentProvider(),
        returnUrl: `${ORIGIN}/orders/${order.id}`,
      }),
    ).rejects.toBeInstanceOf(PaymentUnavailableError);
    expect(await getLatestPaymentIntentForOrder(order.id)).toBeNull();
    expect((await getOrderPaymentView(order.id, { userId: "u-negar", admin: true }))?.payment.enabled).toBe(false);
    expect(await getOrderPaymentView(order.id, { userId: "u-arash", admin: false })).toBeNull();
  });
});

describe("payment lifecycle (fake provider, service level)", () => {
  it("تراکنش pending می‌سازد، در تلاش مجدد همان را برمی‌گرداند و مالکیت/وضعیت سفارش را رعایت می‌کند", async () => {
    const order = await makeOrder("u-sara");
    const provider = createFakeProvider();
    const options = { provider, returnUrl: `${ORIGIN}/orders/${order.id}` };

    expect(await startOrderPaymentForUser(order.id, "u-negar", options)).toBeNull();
    expect(provider.createCalls).toBe(0);

    const first = await startOrderPaymentForUser(order.id, "u-sara", options);
    expect(first).not.toBeNull();
    expect(first?.reused).toBe(false);
    expect(first?.intent.status).toBe("pending");
    expect(first?.intent.provider).toBe("fake");
    expect(first?.intent.orderId).toBe(order.id);
    expect(first?.intent.amount).toBe(order.total);
    expect(first?.intent.currency).toBe("IRT");
    expect(first?.intent.providerReference).toBeTruthy();
    expect(first?.intent.paidAt).toBeNull();
    expect(first?.redirectUrl).toMatch(/^https:\/\/pay\.example\/checkout\//);
    expect(provider.createCalls).toBe(1);

    expect((await getOrderById(order.id))?.status).toBe("pending_payment");
    expect((await getPendingPaymentIntentForOrder(order.id))?.id).toBe(first?.intent.id);

    const second = await startOrderPaymentForUser(order.id, "u-sara", options);
    expect(second?.reused).toBe(true);
    expect(second?.intent.id).toBe(first?.intent.id);
    expect(second?.intent.providerReference).toBe(first?.intent.providerReference);
    expect(second?.redirectUrl).toBe(first?.redirectUrl);
    expect(provider.createCalls).toBe(1);

    const cancelledOrder = await makeOrder("u-sara");
    await cancelOrderAsAdmin(cancelledOrder.id);
    await expect(
      startOrderPaymentForUser(cancelledOrder.id, "u-sara", {
        provider,
        returnUrl: `${ORIGIN}/orders/${cancelledOrder.id}`,
      }),
    ).rejects.toMatchObject({ name: "PaymentWriteError", status: 409, code: "ORDER_NOT_PAYABLE" });
    expect(provider.createCalls).toBe(1);
  });

  it("پاسخ نامعتبر یا آدرس ناامن درگاه تراکنشی ثبت نمی‌کند", async () => {
    const order = await makeOrder("u-sara");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const unsafeProvider = createFakeProvider("unsafe");
      unsafeProvider.createIntent = async () => ({
        providerReference: "unsafe-ref-1",
        redirectUrl: "javascript:alert(1)",
      });
      await expect(
        startOrderPaymentForUser(order.id, "u-sara", {
          provider: unsafeProvider,
          returnUrl: `${ORIGIN}/orders/${order.id}`,
        }),
      ).rejects.toMatchObject({ name: "PaymentWriteError", status: 502, code: "PAYMENT_PROVIDER_INVALID_RESPONSE" });
      expect(await getPendingPaymentIntentForOrder(order.id)).toBeNull();

      const failingProvider = createFakeProvider("failing");
      failingProvider.createIntent = async () => {
        throw new Error("network down");
      };
      await expect(
        startOrderPaymentForUser(order.id, "u-sara", {
          provider: failingProvider,
          returnUrl: `${ORIGIN}/orders/${order.id}`,
        }),
      ).rejects.toMatchObject({ name: "PaymentWriteError", status: 502, code: "PAYMENT_PROVIDER_ERROR" });
      expect(await getLatestPaymentIntentForOrder(order.id)).toBeNull();
      expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_intents WHERE order_id = $1", [order.id])).toBe(0);
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("webhook معتبر سفارش را paid می‌کند، Audit Log یک‌بار ثبت می‌شود و تکرار/رویداد دیگر بی‌اثر است", async () => {
    const order = await makeOrder("u-sara");
    const provider = createFakeProvider();
    const started = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    const intent = started!.intent;
    const eventId = `evt-paid-${order.id}`;
    const event = paidEvent(provider.id, intent, eventId);

    // امضای نامعتبر: نه وضعیتی تغییر می‌کند نه Audit ثبت می‌شود
    await expect(sendWebhook(provider, event, { signature: "invalid" })).rejects.toMatchObject({
      name: "PaymentWebhookVerificationError",
      status: 401,
    });
    expect((await getOrderById(order.id))?.status).toBe("pending_payment");
    expect((await getLatestPaymentIntentForOrder(order.id))?.status).toBe("pending");
    expect(await countAudit("payment.paid", intent.id)).toBe(0);
    expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_events WHERE order_id = $1", [order.id])).toBe(0);

    const paid = await sendWebhook(provider, event);
    expect(paid).toMatchObject({ processed: true, duplicate: false, reason: null });
    expect(paid.intent?.status).toBe("paid");
    expect(paid.intent?.paidAt).toBeTruthy();
    expect(paid.order?.status).toBe("paid");
    expect(paid.order?.orderNumber).toBe(order.orderNumber);
    expect((await getOrderById(order.id))?.status).toBe("paid");
    expect((await getLatestPaymentIntentForOrder(order.id))?.status).toBe("paid");
    expect(await countAudit("payment.paid", intent.id)).toBe(1);

    const db = await getDb();
    const audit = await db.query<{ metadata: Record<string, unknown> | string }>(
      "SELECT metadata FROM audit_logs WHERE action = 'payment.paid' AND entity_id = $1 LIMIT 1",
      [intent.id],
    );
    const meta = typeof audit.rows[0]?.metadata === "string" ? JSON.parse(audit.rows[0].metadata) : audit.rows[0]?.metadata;
    expect(meta).toMatchObject({
      provider: "fake",
      eventId,
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderStatus: "paid",
      amount: order.total,
      currency: "IRT",
    });

    // تکرار همان eventId: idempotent و بدون Audit دوباره
    const replay = await sendWebhook(provider, event);
    expect(replay).toMatchObject({ processed: false, duplicate: true, reason: "duplicate_event" });
    expect(replay.intent?.status).toBe("paid");
    expect(await countAudit("payment.paid", intent.id)).toBe(1);
    expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_events WHERE order_id = $1", [order.id])).toBe(1);

    // رویداد متفاوت روی تراکنش نهایی‌شده: بی‌اثر
    const otherEvent = { ...event, eventId: `evt-paid-other-${order.id}` };
    const ignored = await sendWebhook(provider, otherEvent);
    expect(ignored).toMatchObject({ processed: false, duplicate: false, reason: "already_finalized" });
    expect(ignored.intent?.status).toBe("paid");
    expect(await countAudit("payment.paid", intent.id)).toBe(1);
    expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_events WHERE order_id = $1", [order.id])).toBe(1);

    // پرداخت دوباره برای سفارش paid مجاز نیست
    await expect(
      startOrderPaymentForUser(order.id, "u-sara", {
        provider,
        returnUrl: `${ORIGIN}/orders/${order.id}`,
      }),
    ).rejects.toMatchObject({ name: "PaymentWriteError", status: 409, code: "ORDER_NOT_PAYABLE" });
    expect((await getOrderByIdForUser(order.id, "u-sara"))?.status).toBe("paid");
  });

  it("رویداد با مبلغ/ارز ناهمخوان، ارجاع ناشناخته یا رویداد نامعتبر رد می‌شود", async () => {
    const order = await makeOrder("u-sara");
    const provider = createFakeProvider();
    const started = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    const intent = started!.intent;
    const base = paidEvent(provider.id, intent, `evt-base-${order.id}`);

    await expect(sendWebhook(provider, { ...base, amount: intent.amount + 1 })).rejects.toMatchObject({
      name: "PaymentWriteError",
      status: 400,
      code: "PAYMENT_AMOUNT_MISMATCH",
    });
    await expect(sendWebhook(provider, { ...base, currency: "USD" })).rejects.toMatchObject({
      name: "PaymentWriteError",
      status: 400,
      code: "PAYMENT_AMOUNT_MISMATCH",
    });
    await expect(sendWebhook(provider, { ...base, providerReference: "fake-unknown-ref" })).rejects.toMatchObject({
      name: "PaymentWriteError",
      status: 404,
      code: "PAYMENT_INTENT_NOT_FOUND",
    });
    await expect(sendWebhook(provider, { ...base, provider: "other-gateway" })).rejects.toMatchObject({
      name: "PaymentWebhookVerificationError",
      status: 400,
      code: "PAYMENT_EVENT_INVALID",
    });
    await expect(sendWebhook(provider, { ...base, amount: 10.5 })).rejects.toMatchObject({
      name: "PaymentWebhookVerificationError",
      status: 400,
      code: "PAYMENT_EVENT_INVALID",
    });

    expect(() =>
      normalizeVerifiedPaymentEvent(provider, { ...base, amount: -1 }),
    ).toThrowError(PaymentWebhookVerificationError);

    expect((await getOrderById(order.id))?.status).toBe("pending_payment");
    expect((await getLatestPaymentIntentForOrder(order.id))?.status).toBe("pending");
    expect(await countAudit("payment.paid", intent.id)).toBe(0);
    expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_events WHERE order_id = $1", [order.id])).toBe(0);

    // همان تراکنش با رویداد درست هنوز قابل پرداخت است
    const ok = await sendWebhook(provider, { ...base, eventId: `evt-ok-${order.id}` });
    expect(ok.processed).toBe(true);
    expect((await getOrderById(order.id))?.status).toBe("paid");
  });

  it("رویداد failed/cancelled تراکنش را می‌بندد، سفارش pending می‌ماند و تلاش تازه ممکن است", async () => {
    const order = await makeOrder("u-sara");
    const provider = createFakeProvider();
    const options = { provider, returnUrl: `${ORIGIN}/orders/${order.id}` };

    const first = await startOrderPaymentForUser(order.id, "u-sara", options);
    const intent1 = first!.intent;
    const failedEvent: VerifiedPaymentEvent = {
      provider: provider.id,
      eventId: `evt-failed-${order.id}`,
      type: "payment.failed",
      providerReference: intent1.providerReference ?? "",
      amount: intent1.amount,
      currency: intent1.currency,
      failureReason: "card declined",
    };
    const failed = await sendWebhook(provider, failedEvent);
    expect(failed.processed).toBe(true);
    expect(failed.intent?.status).toBe("failed");
    expect(failed.intent?.failureReason).toBe("card declined");
    expect(failed.order?.status).toBe("pending_payment");
    expect((await getOrderById(order.id))?.status).toBe("pending_payment");
    expect(await countAudit("payment.failed", intent1.id)).toBe(1);

    const failedReplay = await sendWebhook(provider, failedEvent);
    expect(failedReplay).toMatchObject({ processed: false, duplicate: true, reason: "duplicate_event" });
    expect(await countAudit("payment.failed", intent1.id)).toBe(1);

    // پس از failed، تلاش تازه تراکنش جدید می‌سازد
    const second = await startOrderPaymentForUser(order.id, "u-sara", options);
    expect(second?.reused).toBe(false);
    expect(second?.intent.id).not.toBe(intent1.id);
    expect(second?.intent.status).toBe("pending");
    const intent2 = second!.intent;

    const cancelled = await sendWebhook(provider, {
      provider: provider.id,
      eventId: `evt-cancelled-${order.id}`,
      type: "payment.cancelled",
      providerReference: intent2.providerReference ?? "",
      amount: intent2.amount,
      currency: intent2.currency,
    });
    expect(cancelled.processed).toBe(true);
    expect(cancelled.intent?.status).toBe("cancelled");
    expect(cancelled.intent?.failureReason).toBeNull();
    expect(cancelled.order?.status).toBe("pending_payment");
    expect(await countAudit("payment.cancelled", intent2.id)).toBe(1);

    const third = await startOrderPaymentForUser(order.id, "u-sara", options);
    expect(third?.reused).toBe(false);
    expect(third?.intent.id).not.toBe(intent2.id);
    expect(third?.intent.status).toBe("pending");
    expect(provider.createCalls).toBe(3);
    expect(
      await countRows("SELECT COUNT(*)::int AS count FROM payment_intents WHERE order_id = $1", [order.id]),
    ).toBe(3);
  });

  it("لغو سفارش توسط مدیر تراکنش در انتظار را هم لغو می‌کند و webhook دیرهنگام پرداخت را ثبت نمی‌کند", async () => {
    const order = await makeOrder("u-sara");
    const provider = createFakeProvider();
    const started = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    const intent = started!.intent;

    await cancelOrderAsAdmin(order.id);
    const storedIntent = await getLatestPaymentIntentForOrder(order.id);
    expect(storedIntent?.status).toBe("cancelled");
    expect(storedIntent?.failureReason).toBeTruthy();

    const late = await sendWebhook(provider, paidEvent(provider.id, intent, `evt-late-${order.id}`));
    expect(late).toMatchObject({ processed: false, duplicate: false, reason: "already_finalized" });
    expect((await getOrderById(order.id))?.status).toBe("cancelled");
    expect((await getLatestPaymentIntentForOrder(order.id))?.status).toBe("cancelled");
    expect(await countAudit("payment.paid", intent.id)).toBe(0);
    expect(await countRows("SELECT COUNT(*)::int AS count FROM payment_events WHERE order_id = $1", [order.id])).toBe(0);
  });
});
