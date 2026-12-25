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
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { createOrderForUser, getOrderByIdForUser, listOrdersForUser } from "@/lib/repositories/orders";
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
  it("سفارش را با قیمت سمت سرور و اسنپ‌شات محصول می‌سازد", async () => {
    const order = await createOrderForUser("u-sara", {
      items: [
        { productId: "digital-store-pro", quantity: 2 },
        { productId: "telegram-shop-bot", quantity: 1 },
      ],
      notes: "لطفاً سریع تحویل شود.",
    });

    expect(order.id).toMatch(/^ord-/);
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
});
