import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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

import { GET as getMe } from "@/app/api/auth/me/route";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { POST as registerPOST } from "@/app/api/auth/register/route";
import { GET as getHeaderConfig, PUT as putHeaderConfig } from "@/app/api/header-config/route";
import { GET as getAdminProducts, POST as createAdminProduct } from "@/app/api/admin/products/route";
import {
  DELETE as deleteAdminProduct,
  GET as getAdminProduct,
  PUT as updateAdminProduct,
} from "@/app/api/admin/products/[id]/route";
import { GET as getPublicProducts } from "@/app/api/products/route";
import { GET as getPublicProduct } from "@/app/api/products/[id]/route";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { deleteProduct } from "@/lib/repositories/catalog";
import { listAuditLogs } from "@/lib/repositories/audit";
import { SESSION_COOKIE, SESSION_TTL_DEFAULT_SECONDS, SESSION_TTL_REMEMBER_SECONDS } from "@/lib/auth/users";

const ORIGIN = "http://localhost:3000";

type RequestOptions = {
  method?: string;
  body?: unknown;
  rawBody?: string;
  origin?: string | null;
  headers?: Record<string, string>;
};

function makeRequest(path: string, options: RequestOptions = {}): Request {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  const rawBody = options.rawBody ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined);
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

async function loginAs(identifier: string, password: string): Promise<NextResponse> {
  sessionJar.values.clear();
  const response = await loginPOST(
    makeRequest("/api/auth/login", { body: { identifier, password, remember: false } }),
  );
  absorbSessionCookie(response);
  expect(response.status).toBe(200);
  return response;
}

const ADMIN = { identifier: "negar@kodra.ir", password: "KodraAdmin!1405" };
const BUYER = { identifier: "sara.mohammadi@example.com", password: "KodraBuyer!1405" };
const SELLER = { identifier: "arash@devstudio.ir", password: "KodraSeller!1405" };
const ADMIN_PHONE = { identifier: "09120001122", password: "KodraAdmin!1405" };

const createdProductIds: string[] = [];

function validProductBody(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    name: { fa: `محصول تست ${id}`, en: `Test product ${id}` },
    tagline: { fa: "شعار تست", en: "Test tagline" },
    description: { fa: "توضیح تست", en: "Test description" },
    category: "scripts",
    price: 320_000,
    compareAt: 450_000,
    unit: "one-time",
    delivery: ["file", "license"],
    badge: { text: { fa: "تازه", en: "New" }, tone: "accent" },
    rating: 4.5,
    sales: 3,
    version: "v1.0.0",
    icon: "Package",
    tint: "emerald",
    tags: [{ fa: "تست", en: "test" }],
    features: [{ fa: "ویژگی اول", en: "First feature" }],
    featured: false,
    status: "draft",
    ...overrides,
  };
}

beforeAll(async () => {
  const db = await getDb();
  await seedDatabase(db);
});

beforeEach(() => {
  sessionJar.values.clear();
});

afterEach(async () => {
  while (createdProductIds.length > 0) {
    const id = createdProductIds.pop();
    if (id) await deleteProduct(id);
  }
});

afterAll(async () => {
  await resetDbForTests();
});

describe("ورود، ثبت‌نام، نشست و خروج", () => {
  it("ورود با ایمیل و شماره موبایل حساب ادمین موفق است و کوکی امن ست می‌کند", async () => {
    const byEmail = await loginPOST(makeRequest("/api/auth/login", { body: { ...ADMIN, remember: true } }));
    expect(byEmail.status).toBe(200);
    const emailBody = await byEmail.json();
    expect(emailBody.ok).toBe(true);
    expect(emailBody.user.email).toBe("negar@kodra.ir");
    expect(emailBody.user.roles).toContain("admin");
    expect(JSON.stringify(emailBody)).not.toContain("password");

    const cookie = byEmail.cookies.get(SESSION_COOKIE);
    expect(cookie?.value).toBeTruthy();
    expect(cookie?.value.length).toBeGreaterThanOrEqual(40);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("lax");
    expect(cookie?.path).toBe("/");
    expect(cookie?.secure).toBe(false);
    expect(cookie?.maxAge).toBe(SESSION_TTL_REMEMBER_SECONDS);
    const setCookieHeader = byEmail.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(`${SESSION_COOKIE}=`);
    expect(setCookieHeader).toContain("HttpOnly");
    expect(setCookieHeader).toContain("SameSite=lax");
    expect(byEmail.headers.get("cache-control")).toContain("no-store");

    const byPhone = await loginPOST(makeRequest("/api/auth/login", { body: { ...ADMIN_PHONE, remember: false } }));
    expect(byPhone.status).toBe(200);
    expect(byPhone.cookies.get(SESSION_COOKIE)?.maxAge).toBe(SESSION_TTL_DEFAULT_SECONDS);
    expect((await byPhone.json()).user.email).toBe("negar@kodra.ir");
  });

  it("رمز نادرست یا شناسه ناشناس با 401 رد می‌شود و کوکی ست نمی‌شود", async () => {
    const wrongPass = await loginPOST(
      makeRequest("/api/auth/login", { body: { identifier: ADMIN.identifier, password: "wrong-password" } }),
    );
    expect(wrongPass.status).toBe(401);
    expect((await wrongPass.json()).ok).toBe(false);
    expect(wrongPass.cookies.get(SESSION_COOKIE)).toBeUndefined();

    const unknown = await loginPOST(
      makeRequest("/api/auth/login", { body: { identifier: "nobody-unknown@example.com", password: "whatever123" } }),
    );
    expect(unknown.status).toBe(401);
    expect(unknown.cookies.get(SESSION_COOKIE)).toBeUndefined();
  });

  it("پس از ۱۰ تلاش ناموفق، تلاش بعدی با 429 محدود می‌شود", async () => {
    const identifier = "brute-force-target@example.com";
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await loginPOST(
        makeRequest("/api/auth/login", { body: { identifier, password: "bad-password" } }),
      );
      expect(response.status).toBe(401);
    }
    const blocked = await loginPOST(makeRequest("/api/auth/login", { body: { identifier, password: "bad-password" } }));
    expect(blocked.status).toBe(429);
    const blockedBody = await blocked.json();
    expect(blockedBody.ok).toBe(false);
    expect(blockedBody.error).toBeTruthy();
  });

  it("ثبت‌نام بیش از سقف مجاز از یک IP با 429 مسدود می‌شود", async () => {
    const ip = "203.0.113.77";
    for (let i = 0; i < 10; i += 1) {
      const unique = `rl-${Date.now().toString(36)}-${i}`;
      const response = await registerPOST(
        makeRequest("/api/auth/register", {
          body: {
            name: "کاربر تست محدودیت",
            mobile: `0912${String(1000000 + i).slice(-7)}`,
            email: `ratelimit.${unique}@example.com`,
            password: "StrongPass!1405",
            terms: true,
          },
          headers: { "x-forwarded-for": ip },
        }),
      );
      expect(response.status).toBe(201);
    }

    const blocked = await registerPOST(
      makeRequest("/api/auth/register", {
        body: {
          name: "کاربر تست محدودیت",
          mobile: "09129999999",
          email: `ratelimit.blocked.${Date.now().toString(36)}@example.com`,
          password: "StrongPass!1405",
          terms: true,
        },
        headers: { "x-forwarded-for": ip },
      }),
    );
    expect(blocked.status).toBe(429);
    const body = await blocked.json();
    expect(body.ok).toBe(false);
    expect(body.error).toContain("ثبت‌نام");
  });

  it("ثبت‌نام کاربر جدید را می‌سازد، وارد می‌کند و ایمیل/موبایل تکراری را 409 می‌دهد", async () => {
    const unique = Date.now().toString(36);
    const email = `test.user.${unique}@example.com`;
    const mobile = "09121112233";

    const registered = await registerPOST(
      makeRequest("/api/auth/register", {
        body: { name: "کاربر آزمایشی", mobile: `+98 912 111 2233`, email: ` ${email.toUpperCase()} `, password: "StrongPass!1405", terms: true },
      }),
    );
    expect(registered.status).toBe(201);
    const regBody = await registered.json();
    expect(regBody.ok).toBe(true);
    expect(regBody.created).toBe(true);
    expect(regBody.user.email).toBe(email);
    expect(regBody.user.roles).toEqual(["buyer"]);
    expect(regBody.user.level).toBe("basic");
    absorbSessionCookie(registered);
    expect(sessionJar.values.get(SESSION_COOKIE)).toBeTruthy();

    const me = await getMe();
    expect(me.status).toBe(200);
    const meBody = await me.json();
    expect(meBody.ok).toBe(true);
    expect(meBody.user.email).toBe(email);
    expect(meBody.user.roles).toEqual(["buyer"]);

    const duplicateEmail = await registerPOST(
      makeRequest("/api/auth/register", {
        body: { name: "کاربر تکراری", mobile, email, password: "StrongPass!1405", terms: true },
      }),
    );
    expect(duplicateEmail.status).toBe(409);
    const dupEmailBody = await duplicateEmail.json();
    expect(dupEmailBody.field).toBe("email");

    const duplicatePhone = await registerPOST(
      makeRequest("/api/auth/register", {
        body: { name: "کاربر تکراری دوم", mobile, email: `other.${unique}@example.com`, password: "StrongPass!1405", terms: true },
      }),
    );
    expect(duplicatePhone.status).toBe(409);
    expect((await duplicatePhone.json()).field).toBe("mobile");
  });

  it("ثبت‌نام داده نامعتبر، بدنه بزرگ و Content-Type غیر JSON را رد می‌کند", async () => {
    const weak = await registerPOST(
      makeRequest("/api/auth/register", {
        body: { name: "کاربر", mobile: "09121112233", email: "valid@example.com", password: "123", terms: true },
      }),
    );
    expect(weak.status).toBe(400);

    const badTerms = await registerPOST(
      makeRequest("/api/auth/register", {
        body: { name: "کاربر تست", mobile: "09121112233", email: "valid@example.com", password: "StrongPass!1405", terms: false },
      }),
    );
    expect(badTerms.status).toBe(400);

    const nonJson = await registerPOST(
      makeRequest("/api/auth/register", {
        rawBody: "name=x",
        headers: { "content-type": "application/x-www-form-urlencoded" },
      }),
    );
    expect(nonJson.status).toBe(415);

    const oversized = await registerPOST(
      makeRequest("/api/auth/register", {
        body: { name: "a".repeat(20_000), mobile: "09121112233", email: "big@example.com", password: "StrongPass!1405", terms: true },
      }),
    );
    expect(oversized.status).toBe(413);
  });

  it("me بدون نشست کاربر null می‌دهد و خروج نشست را در دیتابیس باطل می‌کند", async () => {
    const anonymous = await getMe();
    expect(anonymous.status).toBe(200);
    expect((await anonymous.json()).user).toBeNull();

    await loginAs(ADMIN.identifier, ADMIN.password);
    const token = sessionJar.values.get(SESSION_COOKIE)!;

    const loggedIn = await getMe();
    expect((await loggedIn.json()).user.email).toBe("negar@kodra.ir");

    const loggedOut = await logoutPOST(makeRequest("/api/auth/logout", { method: "POST" }));
    expect(loggedOut.status).toBe(200);
    expect((await loggedOut.json()).ok).toBe(true);
    expect(loggedOut.cookies.get(SESSION_COOKIE)?.value).toBe("");
    absorbSessionCookie(loggedOut);
    expect(sessionJar.values.has(SESSION_COOKIE)).toBe(false);

    const afterLogout = await getMe();
    expect((await afterLogout.json()).user).toBeNull();

    // حتی اگر کوکی قدیمی دوباره ارسال شود، نشست در دیتابیس باطل شده است.
    sessionJar.values.set(SESSION_COOKIE, token);
    const replay = await getMe();
    expect((await replay.json()).user).toBeNull();
  });
});

describe("RBAC و CSRF روی APIهای مدیریتی", () => {
  it("PUT /api/header-config فقط برای مدیر مجاز است", async () => {
    const anonymous = await putHeaderConfig(makeRequest("/api/header-config", { method: "PUT", body: {} }));
    expect(anonymous.status).toBe(401);

    await loginAs(SELLER.identifier, SELLER.password);
    const seller = await putHeaderConfig(makeRequest("/api/header-config", { method: "PUT", body: {} }));
    expect(seller.status).toBe(403);

    await loginAs(BUYER.identifier, BUYER.password);
    const buyer = await putHeaderConfig(makeRequest("/api/header-config", { method: "PUT", body: {} }));
    expect(buyer.status).toBe(403);

    await loginAs(ADMIN.identifier, ADMIN.password);

    const crossOrigin = await putHeaderConfig(
      makeRequest("/api/header-config", { method: "PUT", body: {}, origin: "http://evil.example" }),
    );
    expect(crossOrigin.status).toBe(403);

    const invalidJson = await putHeaderConfig(
      makeRequest("/api/header-config", { method: "PUT", rawBody: "{not-json" }),
    );
    expect(invalidJson.status).toBe(400);

    const arrayBody = await putHeaderConfig(makeRequest("/api/header-config", { method: "PUT", body: [] }));
    expect(arrayBody.status).toBe(400);

    const oversized = await putHeaderConfig(
      makeRequest("/api/header-config", {
        method: "PUT",
        rawBody: JSON.stringify({ meta: { name: "x".repeat(600_001) } }),
      }),
    );
    expect(oversized.status).toBe(413);

    const read = await getHeaderConfig();
    expect(read.status).toBe(200);
    const config = await read.json();
    expect(config.version).toBe(1);
    expect(Array.isArray(config.nav.items)).toBe(true);
  });

  it("API ادمین محصولات بدون ورود 401، برای خریدار 403 و برای مدیر قابل استفاده است", async () => {
    const anonymousGet = await getAdminProducts();
    expect(anonymousGet.status).toBe(401);
    const anonymousPost = await createAdminProduct(
      makeRequest("/api/admin/products", { body: validProductBody("rbac-test-1") }),
    );
    expect(anonymousPost.status).toBe(401);

    await loginAs(BUYER.identifier, BUYER.password);
    expect((await getAdminProducts()).status).toBe(403);
    const buyerPost = await createAdminProduct(
      makeRequest("/api/admin/products", { body: validProductBody("rbac-test-1") }),
    );
    expect(buyerPost.status).toBe(403);

    await loginAs(ADMIN.identifier, ADMIN.password);
    const adminGet = await getAdminProducts();
    expect(adminGet.status).toBe(200);
    const adminGetBody = await adminGet.json();
    expect(adminGetBody.ok).toBe(true);
    expect(Array.isArray(adminGetBody.products)).toBe(true);
    expect(Array.isArray(adminGetBody.categories)).toBe(true);
    expect(Array.isArray(adminGetBody.sellers)).toBe(true);
  });

  it("چرخه کامل CRUD محصول از API با Audit Log و پنهان‌ماندن پیش‌نویس", async () => {
    await loginAs(ADMIN.identifier, ADMIN.password);
    const id = "api-flow-test-product";

    const crossOrigin = await createAdminProduct(
      makeRequest("/api/admin/products", { body: validProductBody(id), origin: "http://evil.example" }),
    );
    expect(crossOrigin.status).toBe(403);

    const invalid = await createAdminProduct(
      makeRequest("/api/admin/products", { body: validProductBody(id, { compareAt: 100 }) }),
    );
    expect(invalid.status).toBe(400);

    const created = await createAdminProduct(makeRequest("/api/admin/products", { body: validProductBody(id) }));
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.ok).toBe(true);
    expect(createdBody.product.id).toBe(id);
    expect(createdBody.product.status).toBe("draft");
    createdProductIds.push(id);

    const duplicate = await createAdminProduct(makeRequest("/api/admin/products", { body: validProductBody(id) }));
    expect(duplicate.status).toBe(409);

    // پیش‌نویس در API عمومی دیده نمی‌شود ولی در API ادمین بله.
    expect((await getPublicProduct(makeRequest(`/api/products/${id}`), { params: Promise.resolve({ id }) })).status).toBe(404);
    const adminOne = await getAdminProduct(makeRequest(`/api/admin/products/${id}`), {
      params: Promise.resolve({ id }),
    });
    expect(adminOne.status).toBe(200);
    expect((await adminOne.json()).product.status).toBe("draft");

    const publicListBefore = await getPublicProducts(
      makeRequest(`/api/products?pageSize=48`),
    );
    const beforeBody = await publicListBefore.json();
    expect(beforeBody.ok).toBe(true);
    expect(beforeBody.items.map((item: { id: string }) => item.id)).not.toContain(id);

    // انتشار و ویرایش قیمت، تخفیف، نسخه و تحویل.
    const updatePayload = validProductBody(id, {
      name: { fa: "محصول منتشرشده API", en: "API Published Product" },
      category: "api",
      price: 250_000,
      compareAt: 400_000,
      delivery: ["file", "service"],
      version: "v3.0.0",
      status: "published",
      featured: true,
    });
    const updated = await updateAdminProduct(
      makeRequest(`/api/admin/products/${id}`, { method: "PUT", body: updatePayload }),
      { params: Promise.resolve({ id }) },
    );
    expect(updated.status).toBe(200);
    const updatedBody = await updated.json();
    expect(updatedBody.ok).toBe(true);
    expect(updatedBody.product.status).toBe("published");
    expect(updatedBody.product.price).toBe(250_000);
    expect(updatedBody.product.compareAt).toBe(400_000);
    expect(updatedBody.product.version).toBe("v3.0.0");
    expect(updatedBody.product.delivery).toEqual(["file", "service"]);
    expect(updatedBody.product.featured).toBe(true);

    const idMismatch = await updateAdminProduct(
      makeRequest(`/api/admin/products/${id}`, { method: "PUT", body: { ...updatePayload, id: "other-id" } }),
      { params: Promise.resolve({ id }) },
    );
    expect(idMismatch.status).toBe(400);

    const publicOne = await getPublicProduct(makeRequest(`/api/products/${id}`), {
      params: Promise.resolve({ id }),
    });
    expect(publicOne.status).toBe(200);
    expect((await publicOne.json()).product.price).toBe(250_000);

    const publicListAfter = await getPublicProducts(makeRequest(`/api/products?pageSize=48`));
    const afterBody = await publicListAfter.json();
    expect(afterBody.items.map((item: { id: string }) => item.id)).toContain(id);

    await loginAs(BUYER.identifier, BUYER.password);
    const buyerDelete = await deleteAdminProduct(makeRequest(`/api/admin/products/${id}`, { method: "DELETE" }), {
      params: Promise.resolve({ id }),
    });
    expect(buyerDelete.status).toBe(403);

    await loginAs(ADMIN.identifier, ADMIN.password);
    const deleted = await deleteAdminProduct(makeRequest(`/api/admin/products/${id}`, { method: "DELETE" }), {
      params: Promise.resolve({ id }),
    });
    expect(deleted.status).toBe(200);
    expect((await deleted.json()).ok).toBe(true);
    const cleanupIndex = createdProductIds.indexOf(id);
    if (cleanupIndex >= 0) createdProductIds.splice(cleanupIndex, 1);

    const gone = await getPublicProduct(makeRequest(`/api/products/${id}`), {
      params: Promise.resolve({ id }),
    });
    expect(gone.status).toBe(404);
    const adminGone = await getAdminProduct(makeRequest(`/api/admin/products/${id}`), {
      params: Promise.resolve({ id }),
    });
    expect(adminGone.status).toBe(404);

    const audits = await listAuditLogs(200);
    const actions = audits.map((entry) => entry.action);
    expect(actions).toContain("product.create");
    expect(actions).toContain("product.update");
    expect(actions).toContain("product.delete");
    const createAudit = audits.find((entry) => entry.action === "product.create" && entry.entityId === id);
    expect(createAudit?.actorId).toBe("u-negar");
  });

  it("API عمومی محصولات جستجو/فیلتر/صفحه‌بندی را برمی‌گرداند", async () => {
    const response = await getPublicProducts(
      makeRequest("/api/products?cat=bots&sort=price-asc&page=1&pageSize=1"),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.total).toBe(2);
    expect(body.pageSize).toBe(1);
    expect(body.totalPages).toBe(2);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].category).toBe("bots");

    const seedProduct = await getPublicProduct(makeRequest("/api/products/digital-store-pro"), {
      params: Promise.resolve({ id: "digital-store-pro" }),
    });
    expect(seedProduct.status).toBe(200);
    expect((await seedProduct.json()).product.id).toBe("digital-store-pro");
  });
});
