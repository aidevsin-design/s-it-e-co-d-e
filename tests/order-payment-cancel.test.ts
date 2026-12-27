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
import { POST as cancelPOST } from "@/app/api/orders/[id]/cancel/route";
import { SESSION_COOKIE } from "@/lib/auth/users";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { buildOrderPaymentPanelView } from "@/lib/payments/panel";
import {
  PAYMENT_DISABLED_REASON,
  type PaymentProvider,
  type VerifiedPaymentEvent,
} from "@/lib/payments/provider";
import { getOrderPaymentView, handlePaymentWebhook, startOrderPaymentForUser } from "@/lib/payments/service";
import {
  cancelOrderForUser,
  createOrderForUser,
  getOrderById,
} from "@/lib/repositories/orders";
import { getLatestPaymentIntentForOrder } from "@/lib/repositories/payments";
import type { Order, PaymentIntent } from "@/lib/types";

const ORIGIN = "http://localhost:3000";
const BUYER = { identifier: "sara.mohammadi@example.com", password: "KodraBuyer!1405" };

function makeRequest(
  path: string,
  options: { method?: string; origin?: string | null } = {},
): Request {
  const headers: Record<string, string> = { "x-forwarded-host": "localhost:3000" };
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  return new Request(`${ORIGIN}${path}`, { method: options.method ?? "POST", headers });
}

function absorbSessionCookie(response: NextResponse): void {
  const cookie = response.cookies.get(SESSION_COOKIE);
  if (!cookie) return;
  if (cookie.value) sessionJar.values.set(SESSION_COOKIE, cookie.value);
  else sessionJar.values.delete(SESSION_COOKIE);
}

async function loginAs(identifier: string, password: string): Promise<void> {
  sessionJar.values.clear();
  const response = await loginPOST(
    new Request(`${ORIGIN}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, "x-forwarded-host": "localhost:3000" },
      body: JSON.stringify({ identifier, password, remember: false }),
    }),
  );
  absorbSessionCookie(response);
  expect(response.status).toBe(200);
}

async function makeOrder(userId = "u-sara"): Promise<Order> {
  const { order } = await createOrderForUser(userId, {
    items: [{ productId: "seo-api", quantity: 1 }],
  });
  return order;
}

async function countAudit(action: string, entityId: string): Promise<number> {
  const db = await getDb();
  const result = await db.query<{ count: string | number }>(
    "SELECT COUNT(*)::int AS count FROM audit_logs WHERE action = $1 AND entity_id = $2",
    [action, entityId],
  );
  return Number(result.rows[0]?.count ?? 0);
}

function sampleIntent(overrides: Partial<PaymentIntent> = {}): PaymentIntent {
  return {
    id: "pay-secret-id",
    orderId: "ord-sample",
    provider: "fake-gateway",
    providerReference: "ref-secret-123",
    status: "failed",
    amount: 1_500_000,
    currency: "IRT",
    redirectUrl: "https://pay.example/checkout/secret-token",
    failureReason: "secret internal failure detail",
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:01:00.000Z",
    paidAt: null,
    ...overrides,
  };
}

type FakeProvider = PaymentProvider & {
  setNextEvent(event: VerifiedPaymentEvent | null): void;
};

function createFakeProvider(id = "fake"): FakeProvider {
  let counter = 0;
  let nextEvent: VerifiedPaymentEvent | null = null;
  return {
    id,
    enabled: true,
    reason: null,
    async createIntent() {
      counter += 1;
      const providerReference = `fake-ref-${counter}`;
      return {
        providerReference,
        redirectUrl: `https://pay.example/checkout/${providerReference}?token=secret-return-token`,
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

describe("buildOrderPaymentPanelView", () => {
  it("فقط فیلدهای امن آخرین تراکنش را نگه می‌دارد و آدرس درگاه/دلیل خطا/شناسه‌ها را حذف می‌کند", () => {
    const panel = buildOrderPaymentPanelView({
      orderStatus: "pending_payment",
      payment: { enabled: false, provider: "disabled", reason: PAYMENT_DISABLED_REASON },
      intent: sampleIntent(),
    });

    expect(panel).toEqual({
      availability: { enabled: false, provider: "disabled", reason: PAYMENT_DISABLED_REASON },
      latestIntent: {
        status: "failed",
        provider: "fake-gateway",
        amount: 1_500_000,
        currency: "IRT",
        createdAt: "2026-12-20T10:00:00.000Z",
        paidAt: null,
      },
      canPay: false,
    });

    const serialized = JSON.stringify(panel);
    expect(serialized).not.toContain("secret");
    expect(serialized).not.toContain("redirectUrl");
    expect(serialized).not.toContain("failureReason");
    expect(serialized).not.toContain("providerReference");
    expect(serialized).not.toContain("pay-secret-id");
  });

  it("canPay فقط برای سفارش در انتظار پرداخت با درگاه فعال true است و paidAt فقط برای تراکنش paid می‌ماند", () => {
    const enabled = { enabled: true, provider: "fake", reason: "stale-reason" };
    const paidIntent = sampleIntent({ status: "paid", paidAt: "2026-12-20T10:02:00.000Z" });

    const pendingEnabled = buildOrderPaymentPanelView({
      orderStatus: "pending_payment",
      payment: enabled,
      intent: paidIntent,
    });
    expect(pendingEnabled.canPay).toBe(true);
    expect(pendingEnabled.availability).toEqual({ enabled: true, provider: "fake", reason: null });
    expect(pendingEnabled.latestIntent?.paidAt).toBe("2026-12-20T10:02:00.000Z");

    for (const orderStatus of ["paid", "cancelled", "failed", "refunded"] as const) {
      const panel = buildOrderPaymentPanelView({
        orderStatus,
        payment: enabled,
        intent: paidIntent,
      });
      expect(panel.canPay).toBe(false);
    }

    const pendingDisabled = buildOrderPaymentPanelView({
      orderStatus: "pending_payment",
      payment: { enabled: false, provider: "disabled", reason: PAYMENT_DISABLED_REASON },
      intent: sampleIntent({ status: "pending", paidAt: "2026-12-20T10:02:00.000Z" }),
    });
    expect(pendingDisabled.canPay).toBe(false);
    expect(pendingDisabled.latestIntent?.paidAt).toBeNull();
  });

  it("ورودی ناقص/نامعتبر را رد می‌کند و به مقادیر پیش‌فرض امن برمی‌گردد", () => {
    const broken = buildOrderPaymentPanelView({
      orderStatus: "pending_payment",
      payment: { enabled: false, provider: "   ", reason: "" },
      intent: sampleIntent({ status: "weird" as PaymentIntent["status"] }),
    });
    expect(broken.availability).toEqual({
      enabled: false,
      provider: "disabled",
      reason: PAYMENT_DISABLED_REASON,
    });
    expect(broken.latestIntent).toBeNull();
    expect(broken.canPay).toBe(false);

    expect(
      buildOrderPaymentPanelView({
        orderStatus: "pending_payment",
        payment: { enabled: false, provider: "disabled", reason: PAYMENT_DISABLED_REASON },
        intent: sampleIntent({ createdAt: "not-a-date" }),
      }).latestIntent,
    ).toBeNull();

    expect(
      buildOrderPaymentPanelView({
        orderStatus: "pending_payment",
        payment: { enabled: false, provider: "disabled", reason: PAYMENT_DISABLED_REASON },
        intent: sampleIntent({ amount: -5 }),
      }).latestIntent,
    ).toBeNull();
  });
});

describe("cancelOrderForUser و API لغو سفارش خریدار", () => {
  it("فقط مالک سفارش در انتظار پرداخت می‌تواند لغو کند و تراکنش pending هم لغو می‌شود", async () => {
    const order = await makeOrder("u-sara");

    // لغو سفارش برای کاربر دیگر ناموفق است و وضعیت سفارش تغییر نمی‌کند.
    expect(await cancelOrderForUser(order.id, "u-arash")).toBeNull();
    expect((await getOrderById(order.id))?.status).toBe("pending_payment");
    expect(await cancelOrderForUser("ord-does-not-exist", "u-sara")).toBeNull();

    // تراکنش pending با provider شبیه‌ساز ساخته می‌شود تا لغو هم‌زمان آن بررسی شود.
    const provider = createFakeProvider("fake-cancel");
    const started = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    expect(started?.intent.status).toBe("pending");

    const cancelled = await cancelOrderForUser(order.id, "u-sara");
    expect(cancelled?.status).toBe("cancelled");
    expect(cancelled?.id).toBe(order.id);

    const intent = await getLatestPaymentIntentForOrder(order.id);
    expect(intent?.status).toBe("cancelled");
    expect(intent?.failureReason).toBe("سفارش توسط خریدار لغو شد.");

    await expect(cancelOrderForUser(order.id, "u-sara")).rejects.toMatchObject({
      name: "OrderWriteError",
      status: 409,
    });
  });

  it("سفارش paid قابل لغو توسط خریدار نیست", async () => {
    const order = await makeOrder("u-sara");
    const db = await getDb();
    await db.query("UPDATE orders SET status = 'paid' WHERE id = $1", [order.id]);

    await expect(cancelOrderForUser(order.id, "u-sara")).rejects.toMatchObject({
      name: "OrderWriteError",
      status: 409,
    });
    expect((await getOrderById(order.id))?.status).toBe("paid");
  });

  it("API لغو: مهمان ۴۰۱، Origin نامعتبر ۴۰۳، سفارش دیگری ۴۰۴، شناسه بد ۴۰۰", async () => {
    const own = await makeOrder("u-sara");
    const foreign = await makeOrder("u-arash");
    const context = (id: string) => ({ params: Promise.resolve({ id }) });

    const anon = await cancelPOST(makeRequest(`/api/orders/${own.id}/cancel`), context(own.id));
    expect(anon.status).toBe(401);
    expect((await getOrderById(own.id))?.status).toBe("pending_payment");

    await loginAs(BUYER.identifier, BUYER.password);

    const badOrigin = await cancelPOST(
      makeRequest(`/api/orders/${own.id}/cancel`, { origin: "http://evil.example" }),
      context(own.id),
    );
    expect(badOrigin.status).toBe(403);
    expect((await getOrderById(own.id))?.status).toBe("pending_payment");

    const badId = await cancelPOST(makeRequest("/api/orders/bad/cancel"), context("%E0%A4%A"));
    expect(badId.status).toBe(400);

    const foreignResult = await cancelPOST(
      makeRequest(`/api/orders/${foreign.id}/cancel`),
      context(foreign.id),
    );
    expect(foreignResult.status).toBe(404);
    expect((await getOrderById(foreign.id))?.status).toBe("pending_payment");

    const missing = await cancelPOST(
      makeRequest("/api/orders/ord-does-not-exist/cancel"),
      context("ord-does-not-exist"),
    );
    expect(missing.status).toBe(404);
  });

  it("API لغو: مالک سفارش خود را لغو می‌کند، Audit ثبت می‌شود و لغو دوباره ۴۰۹ می‌دهد", async () => {
    const order = await makeOrder("u-sara");
    const context = { params: Promise.resolve({ id: order.id }) };
    await loginAs(BUYER.identifier, BUYER.password);

    const response = await cancelPOST(makeRequest(`/api/orders/${order.id}/cancel`), context);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control") ?? "").toContain("no-store");
    const body = await response.json();
    expect(body).toMatchObject({ ok: true, order: { id: order.id, status: "cancelled" } });

    const db = await getDb();
    const audits = await db.query<{ actor_id: string | null; cancelled_by: string | null }>(
      `SELECT actor_id, metadata->>'cancelledBy' AS cancelled_by
         FROM audit_logs
        WHERE action = 'order.cancel' AND entity_id = $1`,
      [order.id],
    );
    expect(audits.rows).toEqual([{ actor_id: "u-sara", cancelled_by: "customer" }]);

    const again = await cancelPOST(makeRequest(`/api/orders/${order.id}/cancel`), context);
    expect(again.status).toBe(409);
    expect(await countAudit("order.cancel", order.id)).toBe(1);
  });

  it("API لغو: سفارش paid را نمی‌توان لغو کرد و سفارش لغوشده قابل شروع پرداخت نیست", async () => {
    const paidOrder = await makeOrder("u-sara");
    const db = await getDb();
    await db.query("UPDATE orders SET status = 'paid' WHERE id = $1", [paidOrder.id]);

    await loginAs(BUYER.identifier, BUYER.password);
    const paidContext = { params: Promise.resolve({ id: paidOrder.id }) };

    const paidResult = await cancelPOST(
      makeRequest(`/api/orders/${paidOrder.id}/cancel`),
      paidContext,
    );
    expect(paidResult.status).toBe(409);
    expect((await getOrderById(paidOrder.id))?.status).toBe("paid");

    const pending = await makeOrder("u-sara");
    const pendingContext = { params: Promise.resolve({ id: pending.id }) };
    expect((await cancelPOST(makeRequest(`/api/orders/${pending.id}/cancel`), pendingContext)).status).toBe(200);

    await expect(
      startOrderPaymentForUser(pending.id, "u-sara", {
        provider: createFakeProvider("fake-cancel-api"),
        returnUrl: `${ORIGIN}/orders/${pending.id}`,
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
});

describe("پنل پرداخت با داده واقعی سفارش/تراکنش", () => {
  it("وضعیت غیرفعال، تلاش ناموفق، پرداخت موفق و حذف اسرار تراکنش را درست نشان می‌دهد", async () => {
    const order = await makeOrder("u-sara");

    const initial = await getOrderPaymentView(order.id, { userId: "u-sara", admin: false });
    expect(initial).not.toBeNull();
    const initialPanel = buildOrderPaymentPanelView({
      orderStatus: order.status,
      payment: initial!.payment,
      intent: initial!.intent,
    });
    expect(initialPanel.availability.enabled).toBe(false);
    expect(initialPanel.canPay).toBe(false);
    expect(initialPanel.latestIntent).toBeNull();

    const provider = createFakeProvider("fake-panel");
    const started = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    expect(started?.intent.providerReference).toBeTruthy();

    const pendingPanel = buildOrderPaymentPanelView({
      orderStatus: "pending_payment",
      payment: { enabled: true, provider: provider.id, reason: null },
      intent: (await getOrderPaymentView(order.id, { userId: "u-sara", admin: false }, provider))!.intent,
    });
    expect(pendingPanel.canPay).toBe(true);
    expect(pendingPanel.latestIntent).toMatchObject({
      status: "pending",
      provider: "fake-panel",
      amount: order.total,
      currency: "IRT",
      paidAt: null,
    });
    expect(JSON.stringify(pendingPanel)).not.toContain("secret-return-token");

    const event: VerifiedPaymentEvent = {
      provider: provider.id,
      eventId: "evt-panel-paid-1",
      type: "payment.paid",
      providerReference: started!.intent.providerReference ?? "",
      amount: order.total,
      currency: order.currency,
    };
    provider.setNextEvent(event);
    await handlePaymentWebhook(provider, {
      headers: new Headers({ "content-type": "application/json" }),
      rawBody: JSON.stringify({ eventId: event.eventId }),
      requestUrl: `${ORIGIN}/api/payments/webhook/${provider.id}`,
    });

    const paidOrder = await getOrderById(order.id);
    expect(paidOrder?.status).toBe("paid");
    const paidPanel = buildOrderPaymentPanelView({
      orderStatus: paidOrder!.status,
      payment: { enabled: true, provider: provider.id, reason: null },
      intent: (await getOrderPaymentView(order.id, { userId: "u-sara", admin: false }, provider))!.intent,
    });
    expect(paidPanel.canPay).toBe(false);
    expect(paidPanel.latestIntent?.status).toBe("paid");
    expect(paidPanel.latestIntent?.paidAt).toBeTruthy();
    expect(JSON.stringify(paidPanel)).not.toContain("secret");
  });
});
