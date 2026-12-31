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
import { POST as registerPOST } from "@/app/api/auth/register/route";
import { GET as sellersGET } from "@/app/api/sellers/route";
import { GET as myApplicationsGET, POST as applyPOST } from "@/app/api/seller/applications/route";
import { GET as adminApplicationsGET } from "@/app/api/admin/seller-applications/route";
import { PATCH as adminReviewPATCH } from "@/app/api/admin/seller-applications/[id]/route";
import { SESSION_COOKIE } from "@/lib/auth/users";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { resetRateLimitForTests } from "@/lib/rate-limit";
import {
  countSellerApplicationsByStatus,
  isApprovedSeller,
  listApplicationsForUser,
} from "@/lib/repositories/sellers";

const ORIGIN = "http://localhost:3000";
const ADMIN = { identifier: "negar@kodra.ir", password: "KodraAdmin!1405" };
const BUYER = { identifier: "sara.mohammadi@example.com", password: "KodraBuyer!1405" };

type RequestOptions = {
  method?: string;
  body?: unknown;
  rawBody?: string;
  origin?: string | null;
  headers?: Record<string, string>;
};

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.100.${ipCounter}`;
}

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

async function loginAs(identifier: string, password: string): Promise<void> {
  sessionJar.values.clear();
  const response = await loginPOST(makeRequest("/api/auth/login", { body: { identifier, password, remember: false } }));
  absorbSessionCookie(response);
  expect(response.status).toBe(200);
}

type TestAccount = { id: string; email: string; phone: string; password: string; name: string };

const createdUserIds: string[] = [];
const createdApplicationIds: string[] = [];

async function registerFreshUser(label: string): Promise<TestAccount> {
  const suffix = `${Date.now().toString(36)}${Math.floor(Math.random() * 10000)}`;
  const account: TestAccount = {
    id: "",
    email: `seller.tests.${label}.${suffix}@example.com`,
    phone: `0936${String(Math.floor(Math.random() * 10_000_000)).padStart(7, "0")}`,
    password: "StrongPass!1405",
    name: `کاربر فروشنده تست ${label}`,
  };

  sessionJar.values.clear();
  const response = await registerPOST(
    makeRequest("/api/auth/register", {
      body: {
        name: account.name,
        mobile: account.phone,
        email: account.email,
        password: account.password,
        terms: true,
      },
      headers: { "x-forwarded-for": nextIp() },
    }),
  );
  expect(response.status).toBe(201);
  const body = await response.json();
  account.id = body.user.id;
  createdUserIds.push(account.id);
  absorbSessionCookie(response);
  expect(sessionJar.values.get(SESSION_COOKIE)).toBeTruthy();
  return account;
}

async function reviewApplication(applicationId: string, action: "approve" | "reject", note = "") {
  return adminReviewPATCH(
    makeRequest(`/api/admin/seller-applications/${applicationId}`, {
      method: "PATCH",
      body: { action, note },
    }),
    { params: Promise.resolve({ id: applicationId }) },
  );
}

beforeAll(async () => {
  const db = await getDb();
  await seedDatabase(db);
});

beforeEach(() => {
  resetRateLimitPerTest();
});

function resetRateLimitPerTest(): void {
  resetRateLimitForTests();
}

afterAll(async () => {
  const db = await getDb();
  const userIds = createdUserIds.filter(Boolean);
  const appIds = createdApplicationIds.filter(Boolean);

  if (userIds.length > 0) {
    const userPlaceholders = userIds.map((_, index) => `$${index + 1}`).join(", ");
    if (appIds.length > 0) {
      const appPlaceholders = appIds.map((_, index) => `$${userIds.length + index + 1}`).join(", ");
      await db.query(
        `DELETE FROM audit_logs WHERE actor_id IN (${userPlaceholders}) OR entity_id IN (${appPlaceholders})`,
        [...userIds, ...appIds],
      );
    } else {
      await db.query(`DELETE FROM audit_logs WHERE actor_id IN (${userPlaceholders})`, userIds);
    }
    await db.query(`DELETE FROM seller_profiles WHERE user_id IN (${userPlaceholders})`, userIds);
    await db.query(`DELETE FROM seller_applications WHERE user_id IN (${userPlaceholders})`, userIds);
    await db.query(`DELETE FROM sessions WHERE user_id IN (${userPlaceholders})`, userIds);
    await db.query(`DELETE FROM users WHERE id IN (${userPlaceholders})`, userIds);
  }

  await resetDbForTests();
});

describe("seller directory and applications API", () => {
  it("lists seeded approved sellers from the database only", async () => {
    const response = await sellersGET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    const ids = body.sellers.map((seller: { userId: string }) => seller.userId);
    expect(ids).toContain("u-arash");
    expect(ids).toContain("u-negar");
    expect(ids).not.toContain("u-sara");
    const arash = body.sellers.find((seller: { userId: string }) => seller.userId === "u-arash");
    expect(arash.displayName.fa).toBe("استودیو دِو");
    expect(arash.productsCount).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain("@");
  });

  it("runs the full apply → review → publish flow without exposing contact details", async () => {
    const account = await registerFreshUser("approve");

    const anonymousList = await myApplicationsGET();
    // نشست کاربر تازه ثبت‌نام‌شده هنوز برقرار است؛ ابتدا خروج آزمایشی با پاک‌کردن کوکی.
    expect(anonymousList.status).toBe(200);

    sessionJar.values.clear();
    const unauthList = await myApplicationsGET();
    expect(unauthList.status).toBe(401);
    const unauthApply = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: { storeName: "فروشگاه تست", description: "توضیح کامل محصولات فروشگاه تست" },
      }),
    );
    expect(unauthApply.status).toBe(401);

    await loginAs(account.email, account.password);

    const badOrigin = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: { storeName: "فروشگاه تست", description: "توضیح کامل محصولات فروشگاه تست" },
        origin: "http://evil.example",
      }),
    );
    expect(badOrigin.status).toBe(403);

    const invalid = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: { storeName: "x", description: "کوتاه" },
      }),
    );
    expect(invalid.status).toBe(400);

    const invalidWebsite = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName: "استودیو تست",
          description: "محصولات دیجیتال تست برای فروشگاه",
          website: "javascript:alert(1)",
        },
      }),
    );
    expect(invalidWebsite.status).toBe(400);

    const invalidPhone = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName: "استودیو تست",
          description: "محصولات دیجیتال تست برای فروشگاه",
          phone: "12345",
        },
      }),
    );
    expect(invalidPhone.status).toBe(400);

    const storeName = `استودیو تست ${Date.now().toString(36)}`;
    const created = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName,
          description: "محصولات دیجیتال تست برای فروشگاه با توضیح کامل و معتبر.",
          website: "https://seller.example.com",
          phone: "09121234567",
        },
      }),
    );
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.ok).toBe(true);
    expect(createdBody.application.status).toBe("pending");
    expect(createdBody.application.storeName).toBe(storeName);
    expect(createdBody.application.website).toBe("https://seller.example.com");
    const applicationId: string = createdBody.application.id;
    createdApplicationIds.push(applicationId);

    const duplicate = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName: "فروشگاه دوم",
          description: "توضیح فروشگاه دوم برای بررسی درخواست تکراری.",
        },
      }),
    );
    expect(duplicate.status).toBe(409);

    const mine = await myApplicationsGET();
    expect(mine.status).toBe(200);
    const mineBody = await mine.json();
    expect(mineBody.ok).toBe(true);
    expect(mineBody.seller).toBe(false);
    expect(mineBody.applications).toHaveLength(1);
    expect(mineBody.applications[0].id).toBe(applicationId);

    // درخواست در انتظار نباید در فهرست عمومی بیاید.
    const publicPending = await sellersGET();
    const publicPendingBody = await publicPending.json();
    expect(publicPendingBody.sellers.some((seller: { userId: string }) => seller.userId === account.id)).toBe(false);

    // دسترسی ادمین
    sessionJar.values.clear();
    const anonAdmin = await adminApplicationsGET(makeRequest("/api/admin/seller-applications"));
    expect(anonAdmin.status).toBe(401);

    await loginAs(BUYER.identifier, BUYER.password);
    const buyerAdminList = await adminApplicationsGET(makeRequest("/api/admin/seller-applications"));
    expect(buyerAdminList.status).toBe(403);
    const buyerReview = await reviewApplication(applicationId, "approve");
    expect(buyerReview.status).toBe(403);

    await loginAs(ADMIN.identifier, ADMIN.password);
    const adminList = await adminApplicationsGET(makeRequest("/api/admin/seller-applications?status=all"));
    expect(adminList.status).toBe(200);
    const adminListBody = await adminList.json();
    expect(adminListBody.ok).toBe(true);
    expect(adminListBody.counts.pending).toBeGreaterThanOrEqual(1);
    const found = adminListBody.applications.find((item: { id: string }) => item.id === applicationId);
    expect(found).toBeTruthy();
    expect(found.applicant.email).toBe(account.email);
    expect(found.status).toBe("pending");

    const pendingOnly = await adminApplicationsGET(makeRequest("/api/admin/seller-applications?status=pending"));
    const pendingOnlyBody = await pendingOnly.json();
    expect(pendingOnlyBody.applications.every((item: { status: string }) => item.status === "pending")).toBe(true);

    const badStatus = await adminApplicationsGET(makeRequest("/api/admin/seller-applications?status=bogus"));
    const badStatusBody = await badStatus.json();
    expect(badStatusBody.status).toBe("all");

    const badAction = await adminReviewPATCH(
      makeRequest(`/api/admin/seller-applications/${applicationId}`, {
        method: "PATCH",
        body: { action: "publish" },
      }),
      { params: Promise.resolve({ id: applicationId }) },
    );
    expect(badAction.status).toBe(400);

    const badOriginReview = await adminReviewPATCH(
      makeRequest(`/api/admin/seller-applications/${applicationId}`, {
        method: "PATCH",
        body: { action: "approve" },
        origin: "http://evil.example",
      }),
      { params: Promise.resolve({ id: applicationId }) },
    );
    expect(badOriginReview.status).toBe(403);

    const missing = await reviewApplication("sa-does-not-exist", "approve");
    expect(missing.status).toBe(404);

    const approved = await reviewApplication(applicationId, "approve", "مدارک کامل بود.");
    expect(approved.status).toBe(200);
    const approvedBody = await approved.json();
    expect(approvedBody.ok).toBe(true);
    expect(approvedBody.application.status).toBe("approved");
    expect(approvedBody.application.reviewNote).toBe("مدارک کامل بود.");
    expect(approvedBody.application.reviewedAt).toBeTruthy();

    const secondReview = await reviewApplication(applicationId, "reject");
    expect(secondReview.status).toBe(409);

    // نقش فروشنده و پروفایل تأییدشده در DB
    expect(await isApprovedSeller(account.id)).toBe(true);
    const db = await getDb();
    const userRow = await db.query<{ roles: string[] }>("SELECT roles FROM users WHERE id = $1", [account.id]);
    expect(userRow.rows[0]?.roles).toContain("seller");
    expect(userRow.rows[0]?.roles).toContain("buyer");
    const profileRow = await db.query<{ status: string; display_name_fa: string }>(
      "SELECT status, display_name_fa FROM seller_profiles WHERE user_id = $1",
      [account.id],
    );
    expect(profileRow.rows[0]).toMatchObject({ status: "approved", display_name_fa: storeName });

    // انتشار در فهرست عمومی بدون افشای ایمیل/تلفن
    const publicAfter = await sellersGET();
    const publicAfterText = await publicAfter.text();
    expect(publicAfterText).not.toContain(account.email);
    expect(publicAfterText).not.toContain(account.phone);
    expect(publicAfterText).not.toContain("09121234567");
    const publicAfterBody = JSON.parse(publicAfterText);
    const published = publicAfterBody.sellers.find((seller: { userId: string }) => seller.userId === account.id);
    expect(published).toBeTruthy();
    expect(published.displayName.fa).toBe(storeName);
    expect(published.description).toContain("محصولات دیجیتال تست");
    expect(published.website).toBe("https://seller.example.com");
    expect(published.productsCount).toBe(0);

    // فروشنده تأییدشده نمی‌تواند درخواست تازه ثبت کند
    await loginAs(account.email, account.password);
    const reapplyApproved = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName: "فروشگاه تازه",
          description: "توضیح فروشگاه تازه برای فروشنده تأییدشده.",
        },
      }),
    );
    expect(reapplyApproved.status).toBe(409);
  });

  it("lets rejected applicants see the review note and apply again", async () => {
    const account = await registerFreshUser("reject");

    const firstApply = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName: "فروشگاه اول",
          description: "توضیح اولیه فروشگاه برای درخواست آزمایشی.",
        },
      }),
    );
    expect(firstApply.status).toBe(201);
    const firstId: string = (await firstApply.json()).application.id;
    createdApplicationIds.push(firstId);

    await loginAs(ADMIN.identifier, ADMIN.password);
    const rejected = await reviewApplication(firstId, "reject", "لطفاً نمونه‌کار اضافه کنید.");
    expect(rejected.status).toBe(200);
    const rejectedBody = await rejected.json();
    expect(rejectedBody.application.status).toBe("rejected");
    expect(rejectedBody.application.reviewNote).toBe("لطفاً نمونه‌کار اضافه کنید.");

    expect(await isApprovedSeller(account.id)).toBe(false);

    const publicAfterReject = await sellersGET();
    const publicBody = await publicAfterReject.json();
    expect(publicBody.sellers.some((seller: { userId: string }) => seller.userId === account.id)).toBe(false);

    await loginAs(account.email, account.password);
    const mine = await listApplicationsForUser(account.id);
    expect(mine).toHaveLength(1);
    expect(mine[0].status).toBe("rejected");
    expect(mine[0].reviewNote).toBe("لطفاً نمونه‌کار اضافه کنید.");

    const secondApply = await applyPOST(
      makeRequest("/api/seller/applications", {
        body: {
          storeName: "فروشگاه دوم",
          description: "توضیح تازه فروشگاه همراه با نمونه‌کارهای اضافه‌شده.",
          website: "https://second.example.com",
        },
      }),
    );
    expect(secondApply.status).toBe(201);
    const secondBody = await secondApply.json();
    expect(secondBody.application.status).toBe("pending");
    createdApplicationIds.push(secondBody.application.id);

    const counts = await countSellerApplicationsByStatus();
    expect(counts.approved).toBeGreaterThanOrEqual(1);
    expect(counts.rejected).toBeGreaterThanOrEqual(1);
    expect(counts.pending).toBeGreaterThanOrEqual(1);
  });
});
