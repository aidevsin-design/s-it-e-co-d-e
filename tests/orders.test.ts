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
import { GET as listOrdersGET, POST as createOrderPOST } from "@/app/api/orders/route";
import { GET as getOrderGET } from "@/app/api/orders/[id]/route";
import { GET as adminOrdersGET } from "@/app/api/admin/orders/route";
import { PATCH as adminOrderPATCH } from "@/app/api/admin/orders/[id]/route";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import {
  cancelOrderAsAdmin,
  createOrderForUser,
  getOrderByIdForUser,
  listOrdersForAdmin,
  listOrdersForUser,
} from "@/lib/repositories/orders";
import { getAdminDashboardStats } from "@/lib/repositories/admin-dashboard";
import { SESSION_COOKIE } from "@/lib/auth/users";

const ORIGIN = "http://localhost:3000";
const BUYER = { identifier: "sara.mohammadi@example.com", password: "KodraBuyer!1405" };
const ADMIN = { identifier: "negar@kodra.ir", password: "KodraAdmin!1405" };

function makeRequest(path: string, options: { method?: string; body?: unknown; origin?: string | null; headers?: Record<string, string> } = {}): Request {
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

describe("orders repository", () => {
  it("سفارش را با قیمت سمت سرور، شماره خوانا و اسنپ‌شات محصول می‌سازد", async () => {
    const { order, created } = await createOrderForUser("u-sara", {
      items: [
        { productId: "digital-store-pro", quantity: 2 },
        { productId: "telegram-shop-bot", quantity: 1 },
      ],
      notes: "لطفاً سریع تحویل شود.",
    });

    expect(created).toBe(true);
    expect(order.id).toMatch(/^ord-/);
    expect(order.orderNumber).toMatch(/^KD-\d{6}$/);
    expect(order.userId).toBe("u-sara");
    expect(order.status).toBe("pending_payment");
    expect(order.currency).toBe("IRT");
    expect(order.items).toHaveLength(2);
    expect(order.notes).toBe("لطفاً سریع تحویل شود.");

    const digital = order.items.find((item) => item.productId === "digital-store-pro");
    const bot = order.items.find((item) => item.productId === "telegram-shop-bot");
    expect(digital?.unitPrice).toBe(4_850_000);
    expect(digital?.quantity).toBe(2);
    expect(digital?.lineTotal).toBe(9_700_000);
    expect(bot?.unitPrice).toBe(2_400_000);
    expect(bot?.lineTotal).toBe(2_400_000);
    expect(order.subtotal).toBe(12_100_000);
    expect(order.discountTotal).toBe(0);
    expect(order.total).toBe(12_100_000);

    const own = await getOrderByIdForUser(order.id, "u-sara");
    expect(own?.id).toBe(order.id);
    expect(own?.orderNumber).toBe(order.orderNumber);
    expect(await getOrderByIdForUser(order.id, "u-negar")).toBeNull();

    const listed = await listOrdersForUser("u-sara", { limit: 10 });
    expect(listed.some((item) => item.id === order.id)).toBe(true);

    const db = await getDb();
    const count = await db.query<{ orders_count: string | number }>(
      "SELECT orders_count FROM users WHERE id = $1 LIMIT 1",
      ["u-sara"],
    );
    expect(Number(count.rows[0]?.orders_count ?? 0)).toBeGreaterThan(0);
  });

  it("محصول ناموجود یا منتشرنشده را رد می‌کند", async () => {
    await expect(
      createOrderForUser("u-sara", { items: [{ productId: "no-such-product", quantity: 1 }] }),
    ).rejects.toMatchObject({ name: "OrderWriteError", status: 400 });

    const db = await getDb();
    await db.query("UPDATE products SET status = 'draft' WHERE id = 'admin-dashboard-kit'");
    try {
      await expect(
        createOrderForUser("u-sara", { items: [{ productId: "admin-dashboard-kit", quantity: 1 }] }),
      ).rejects.toMatchObject({ name: "OrderWriteError", status: 400 });
    } finally {
      await db.query("UPDATE products SET status = 'published' WHERE id = 'admin-dashboard-kit'");
    }
  });

  it("idempotencyKey از سفارش تکراری جلوگیری می‌کند و شماره سفارش‌ها یکتاست", async () => {
    const key = "repo-idem-key-0001";
    const first = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
      idempotencyKey: key,
    });
    expect(first.created).toBe(true);
    expect(first.order.orderNumber).toMatch(/^KD-\d{6}$/);

    const replay = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
      idempotencyKey: key,
    });
    expect(replay.created).toBe(false);
    expect(replay.order.id).toBe(first.order.id);
    expect(replay.order.orderNumber).toBe(first.order.orderNumber);

    // یکتایی idempotencyKey به ازای هر کاربر است؛ همان کلید برای کاربر دیگر سفارش جدا می‌سازد.
    const otherUser = await createOrderForUser("u-negar", {
      items: [{ productId: "tts-api", quantity: 1 }],
      idempotencyKey: key,
    });
    expect(otherUser.created).toBe(true);
    expect(otherUser.order.id).not.toBe(first.order.id);
    expect(otherUser.order.orderNumber).not.toBe(first.order.orderNumber);

    const second = await createOrderForUser("u-sara", { items: [{ productId: "tts-api", quantity: 1 }] });
    expect(second.created).toBe(true);
    expect(second.order.orderNumber).not.toBe(first.order.orderNumber);

    const db = await getDb();
    const rows = await db.query<{ count: string | number }>(
      "SELECT COUNT(*)::int AS count FROM orders WHERE user_id = 'u-sara' AND idempotency_key = $1",
      [key],
    );
    expect(Number(rows.rows[0]?.count ?? 0)).toBe(1);
  });

  it("لغو مدیر فقط برای سفارش در انتظار پرداخت مجاز است و سفارش لغوشده برای مشتری می‌ماند", async () => {
    const { order } = await createOrderForUser("u-negar", {
      items: [{ productId: "seo-api", quantity: 1 }],
    });

    const cancelled = await cancelOrderAsAdmin(order.id);
    expect(cancelled?.status).toBe("cancelled");
    expect(cancelled?.orderNumber).toBe(order.orderNumber);
    expect(cancelled?.items).toHaveLength(1);

    await expect(cancelOrderAsAdmin(order.id)).rejects.toMatchObject({ name: "OrderWriteError", status: 409 });
    expect(await cancelOrderAsAdmin("ord-missing")).toBeNull();

    const own = await getOrderByIdForUser(order.id, "u-negar");
    expect(own?.status).toBe("cancelled");

    const cancelledList = await listOrdersForAdmin({ status: "cancelled", limit: 100 });
    expect(cancelledList.every((item) => item.status === "cancelled")).toBe(true);
    const found = cancelledList.find((item) => item.id === order.id);
    expect(found).toBeTruthy();
    expect(found?.customer.id).toBe("u-negar");
    expect(found?.customer.email).toBe(ADMIN.identifier);
    expect(found?.items).toHaveLength(1);
  });
});

describe("orders API", () => {
  it("بدون ورود 401 می‌دهد و با کاربر واردشده سفارش می‌سازد/می‌خواند", async () => {
    const anon = await listOrdersGET();
    expect(anon.status).toBe(401);

    await loginAs(BUYER.identifier, BUYER.password);

    const bad = await createOrderPOST(
      makeRequest("/api/orders", { body: { items: [] } }),
    );
    expect(bad.status).toBe(400);

    const created = await createOrderPOST(
      makeRequest("/api/orders", {
        body: {
          items: [
            { productId: "seo-api", quantity: 1 },
            { productId: "tts-api", quantity: 2 },
          ],
          notes: "سفارش تست API",
        },
      }),
    );
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.ok).toBe(true);
    expect(createdBody.replayed).toBe(false);
    expect(createdBody.order.orderNumber).toMatch(/^KD-\d{6}$/);
    expect(createdBody.order.status).toBe("pending_payment");
    expect(createdBody.order.userId).toBe("u-sara");
    expect(createdBody.order.total).toBe(890_000 + 690_000 * 2);

    const list = await listOrdersGET();
    expect(list.status).toBe(200);
    const listBody = await list.json();
    expect(listBody.ok).toBe(true);
    expect(listBody.orders.some((o: { id: string }) => o.id === createdBody.order.id)).toBe(true);

    const own = await getOrderGET(makeRequest(`/api/orders/${createdBody.order.id}`), {
      params: Promise.resolve({ id: createdBody.order.id }),
    });
    expect(own.status).toBe(200);
    const ownBody = await own.json();
    expect(ownBody.order.id).toBe(createdBody.order.id);
    expect(ownBody.order.orderNumber).toBe(createdBody.order.orderNumber);

    // کاربر دیگر نباید سفارش دیگری را ببیند
    await loginAs("arash@devstudio.ir", "KodraSeller!1405");
    const forbidden = await getOrderGET(makeRequest(`/api/orders/${createdBody.order.id}`), {
      params: Promise.resolve({ id: createdBody.order.id }),
    });
    expect(forbidden.status).toBe(404);

    // ادمین می‌تواند سفارش را ببیند
    await loginAs(ADMIN.identifier, ADMIN.password);
    const adminView = await getOrderGET(makeRequest(`/api/orders/${createdBody.order.id}`), {
      params: Promise.resolve({ id: createdBody.order.id }),
    });
    expect(adminView.status).toBe(200);
  });

  it("ثبت تکراری با همان idempotencyKey سفارش دوم نمی‌سازد و Audit Log را تکرار نمی‌کند", async () => {
    await loginAs(BUYER.identifier, BUYER.password);
    const key = "api-idem-key-0001";
    const body = { items: [{ productId: "seo-api", quantity: 1 }], idempotencyKey: key };

    const first = await createOrderPOST(makeRequest("/api/orders", { body }));
    expect(first.status).toBe(201);
    const firstBody = await first.json();
    expect(firstBody.replayed).toBe(false);
    expect(firstBody.order.orderNumber).toMatch(/^KD-\d{6}$/);

    const second = await createOrderPOST(makeRequest("/api/orders", { body }));
    expect(second.status).toBe(200);
    const secondBody = await second.json();
    expect(secondBody.replayed).toBe(true);
    expect(secondBody.order.id).toBe(firstBody.order.id);
    expect(secondBody.order.orderNumber).toBe(firstBody.order.orderNumber);

    const db = await getDb();
    const ordersCount = await db.query<{ count: string | number }>(
      "SELECT COUNT(*)::int AS count FROM orders WHERE user_id = 'u-sara' AND idempotency_key = $1",
      [key],
    );
    expect(Number(ordersCount.rows[0]?.count ?? 0)).toBe(1);

    const auditCount = await db.query<{ count: string | number }>(
      "SELECT COUNT(*)::int AS count FROM audit_logs WHERE action = 'order.create' AND entity_id = $1",
      [firstBody.order.id],
    );
    expect(Number(auditCount.rows[0]?.count ?? 0)).toBe(1);

    const invalidKey = await createOrderPOST(
      makeRequest("/api/orders", {
        body: { items: [{ productId: "seo-api", quantity: 1 }], idempotencyKey: "short" },
      }),
    );
    expect(invalidKey.status).toBe(400);
  });

  it("درخواست با مبدأ نامعتبر رد می‌شود", async () => {
    await loginAs(BUYER.identifier, BUYER.password);
    const blocked = await createOrderPOST(
      makeRequest("/api/orders", {
        body: { items: [{ productId: "seo-api", quantity: 1 }] },
        origin: "http://evil.example",
      }),
    );
    expect(blocked.status).toBe(403);
  });

  it("API مدیریت سفارش‌ها فقط برای ادمین است، فیلتر وضعیت دارد و لغو سفارش را ثبت می‌کند", async () => {
    const { order: pendingOrder } = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
      notes: "برای تست لغو مدیریت",
    });

    // بدون ورود
    const anonList = await adminOrdersGET(makeRequest("/api/admin/orders"));
    expect(anonList.status).toBe(401);
    const anonPatch = await adminOrderPATCH(
      makeRequest(`/api/admin/orders/${pendingOrder.id}`, { method: "PATCH", body: { status: "cancelled" } }),
      { params: Promise.resolve({ id: pendingOrder.id }) },
    );
    expect(anonPatch.status).toBe(401);

    // خریدار و فروشنده اجازه ندارند
    await loginAs(BUYER.identifier, BUYER.password);
    const buyerList = await adminOrdersGET(makeRequest("/api/admin/orders"));
    expect(buyerList.status).toBe(403);
    const buyerPatch = await adminOrderPATCH(
      makeRequest(`/api/admin/orders/${pendingOrder.id}`, { method: "PATCH", body: { status: "cancelled" } }),
      { params: Promise.resolve({ id: pendingOrder.id }) },
    );
    expect(buyerPatch.status).toBe(403);

    await loginAs("arash@devstudio.ir", "KodraSeller!1405");
    const sellerList = await adminOrdersGET(makeRequest("/api/admin/orders"));
    expect(sellerList.status).toBe(403);

    // ادمین: فهرست همراه با اطلاعات مشتری و اقلام
    await loginAs(ADMIN.identifier, ADMIN.password);
    const list = await adminOrdersGET(makeRequest("/api/admin/orders?limit=50"));
    expect(list.status).toBe(200);
    const listBody = await list.json();
    expect(listBody.ok).toBe(true);
    const found = listBody.orders.find((o: { id: string }) => o.id === pendingOrder.id);
    expect(found).toBeTruthy();
    expect(found.orderNumber).toBe(pendingOrder.orderNumber);
    expect(found.customer.email).toBe(BUYER.identifier);
    expect(found.customer.name.fa.length).toBeGreaterThan(0);
    expect(found.items).toHaveLength(1);
    expect(found.notes).toBe("برای تست لغو مدیریت");

    const badStatus = await adminOrdersGET(makeRequest("/api/admin/orders?status=bogus"));
    expect(badStatus.status).toBe(400);

    const filtered = await adminOrdersGET(makeRequest("/api/admin/orders?status=pending_payment&limit=2"));
    expect(filtered.status).toBe(200);
    const filteredBody = await filtered.json();
    expect(filteredBody.orders.length).toBeLessThanOrEqual(2);
    expect(filteredBody.orders.every((o: { status: string }) => o.status === "pending_payment")).toBe(true);

    // درخواست‌های نامعتبر
    const badBody = await adminOrderPATCH(
      makeRequest(`/api/admin/orders/${pendingOrder.id}`, { method: "PATCH", body: { status: "paid" } }),
      { params: Promise.resolve({ id: pendingOrder.id }) },
    );
    expect(badBody.status).toBe(400);

    const badOrigin = await adminOrderPATCH(
      makeRequest(`/api/admin/orders/${pendingOrder.id}`, {
        method: "PATCH",
        body: { status: "cancelled" },
        origin: "http://evil.example",
      }),
      { params: Promise.resolve({ id: pendingOrder.id }) },
    );
    expect(badOrigin.status).toBe(403);

    const missing = await adminOrderPATCH(
      makeRequest("/api/admin/orders/ord-does-not-exist", { method: "PATCH", body: { status: "cancelled" } }),
      { params: Promise.resolve({ id: "ord-does-not-exist" }) },
    );
    expect(missing.status).toBe(404);

    const badId = await adminOrderPATCH(
      makeRequest("/api/admin/orders/bad", { method: "PATCH", body: { status: "cancelled" } }),
      { params: Promise.resolve({ id: "%E0%A4%A" }) },
    );
    expect(badId.status).toBe(400);

    // لغو موفق
    const cancelled = await adminOrderPATCH(
      makeRequest(`/api/admin/orders/${pendingOrder.id}`, { method: "PATCH", body: { status: "cancelled" } }),
      { params: Promise.resolve({ id: pendingOrder.id }) },
    );
    expect(cancelled.status).toBe(200);
    const cancelledBody = await cancelled.json();
    expect(cancelledBody.ok).toBe(true);
    expect(cancelledBody.order.status).toBe("cancelled");
    expect(cancelledBody.order.id).toBe(pendingOrder.id);

    // لغو دوباره پذیرفته نیست
    const again = await adminOrderPATCH(
      makeRequest(`/api/admin/orders/${pendingOrder.id}`, { method: "PATCH", body: { status: "cancelled" } }),
      { params: Promise.resolve({ id: pendingOrder.id }) },
    );
    expect(again.status).toBe(409);

    const db = await getDb();
    const auditRows = await db.query<{ count: string | number }>(
      "SELECT COUNT(*)::int AS count FROM audit_logs WHERE action = 'order.cancel' AND entity_id = $1",
      [pendingOrder.id],
    );
    expect(Number(auditRows.rows[0]?.count ?? 0)).toBe(1);

    const cancelledList = await adminOrdersGET(makeRequest("/api/admin/orders?status=cancelled"));
    expect(cancelledList.status).toBe(200);
    const cancelledListBody = await cancelledList.json();
    expect(cancelledListBody.orders.some((o: { id: string }) => o.id === pendingOrder.id)).toBe(true);

    // مشتری سفارش لغوشده را همچنان می‌بیند
    await loginAs(BUYER.identifier, BUYER.password);
    const own = await getOrderGET(makeRequest(`/api/orders/${pendingOrder.id}`), {
      params: Promise.resolve({ id: pendingOrder.id }),
    });
    expect(own.status).toBe(200);
    const ownBody = await own.json();
    expect(ownBody.order.status).toBe("cancelled");
  });
});

describe("admin dashboard stats", () => {
  it("آمار واقعی محصولات/سفارش‌ها/درآمد پرداخت‌شده و آخرین سفارش‌ها را برمی‌گرداند", async () => {
    const before = await getAdminDashboardStats();

    const pending = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
    });
    const paid = await createOrderForUser("u-arash", {
      items: [{ productId: "tts-api", quantity: 2 }],
    });
    const db = await getDb();
    await db.query("UPDATE orders SET status = 'paid' WHERE id = $1", [paid.order.id]);

    const after = await getAdminDashboardStats();
    expect(after.orders.total).toBe(before.orders.total + 2);
    expect(after.orders.paidCount).toBe(before.orders.paidCount + 1);
    expect(after.orders.revenuePaid).toBe(before.orders.revenuePaid + paid.order.total);
    expect(after.orders.byStatus.paid).toBe(before.orders.byStatus.paid + 1);
    expect(after.orders.byStatus.pending_payment).toBe(before.orders.byStatus.pending_payment + 1);
    expect(after.orders.last30Days).toBe(before.orders.last30Days + 2);
    expect(after.products.total).toBeGreaterThan(0);
    expect(after.products.total).toBe(
      after.products.published + after.products.draft + after.products.archived,
    );
    expect(after.users.total).toBeGreaterThanOrEqual(3);
    expect(after.recentOrders.length).toBeLessThanOrEqual(8);
    expect(after.recentOrders[0]).toMatchObject({
      id: paid.order.id,
      orderNumber: paid.order.orderNumber,
      status: "paid",
      total: paid.order.total,
      currency: paid.order.currency,
    });
    expect(typeof after.recentOrders[0]?.customerName).toBe("string");
    expect(after.recentOrders.some((o) => o.id === pending.order.id)).toBe(true);
    expect(JSON.stringify(after)).not.toContain("password");
  });
});
