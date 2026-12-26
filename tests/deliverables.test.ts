import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { access, mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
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
import { PATCH as adminDeliverablePATCH } from "@/app/api/admin/deliverables/[id]/route";
import { POST as adminDeliverableUploadPOST } from "@/app/api/admin/deliverables/[id]/upload/route";
import { GET as downloadGET } from "@/app/api/deliverables/[id]/download/route";
import { GET as orderDeliverablesGET } from "@/app/api/orders/[id]/deliverables/route";
import { SESSION_COOKIE } from "@/lib/auth/users";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import {
  buildDownloadUrl,
  DEFAULT_DOWNLOAD_TTL_SECONDS,
  isDownloadExpired,
  signDownloadToken,
  verifyDownloadToken,
} from "@/lib/deliverables/signed-url";
import { uploadDeliverableFileAsAdmin } from "@/lib/deliverables/service";
import {
  isUploadPath,
  MAX_DELIVERABLE_FILE_BYTES,
  removeUploadedDeliverableFile,
  resolveWithinRoot,
  sanitizeUploadFileName,
  storeUploadedDeliverableFile,
} from "@/lib/deliverables/storage";
import { handlePaymentWebhook, startOrderPaymentForUser } from "@/lib/payments/service";
import type { PaymentProvider, VerifiedPaymentEvent } from "@/lib/payments/provider";
import { createDeliverablesForOrder, listDeliverablesForOrder } from "@/lib/repositories/deliverables";
import { createOrderForUser, getOrderById } from "@/lib/repositories/orders";

const ORIGIN = "http://localhost:3000";
const BUYER = { identifier: "sara.mohammadi@example.com", password: "KodraBuyer!1405" };
const ADMIN = { identifier: "negar@kodra.ir", password: "KodraAdmin!1405" };
const SELLER = { identifier: "arash@devstudio.ir", password: "KodraSeller!1405" };

let tempRoot = "";
let previousRoot: string | undefined;
let previousSecret: string | undefined;

function makeRequest(
  urlPath: string,
  options: { method?: string; body?: unknown; origin?: string | null; headers?: Record<string, string> } = {},
): Request {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  const rawBody = options.body !== undefined ? JSON.stringify(options.body) : undefined;
  if (rawBody !== undefined && !headers["content-type"]) headers["content-type"] = "application/json";
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  headers["x-forwarded-host"] = "localhost:3000";
  return new Request(`${ORIGIN}${urlPath}`, {
    method: options.method ?? (rawBody === undefined ? "GET" : "POST"),
    headers,
    body: rawBody,
  });
}

function contextFor(id: string) {
  return { params: Promise.resolve({ id }) };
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

async function setOrderStatus(orderId: string, status: string): Promise<void> {
  const db = await getDb();
  await db.query("UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1", [orderId, status]);
}

async function createPaidOrder(productId = "digital-store-pro") {
  const { order } = await createOrderForUser("u-sara", { items: [{ productId, quantity: 1 }] });
  await setOrderStatus(order.id, "paid");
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

function localPath(url: string): string {
  const parsed = new URL(url, ORIGIN);
  return `${parsed.pathname}${parsed.search}`;
}

function makeUploadRequest(
  deliverableId: string,
  options: {
    file?: { name: string; content: string };
    origin?: string | null;
    jsonBody?: string;
  } = {},
): Request {
  const headers: Record<string, string> = {
    "x-forwarded-host": "localhost:3000",
  };
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  const url = `${ORIGIN}/api/admin/deliverables/${encodeURIComponent(deliverableId)}/upload`;

  if (options.jsonBody !== undefined) {
    headers["content-type"] = "application/json";
    return new Request(url, { method: "POST", headers, body: options.jsonBody });
  }

  const form = new FormData();
  if (options.file) {
    form.append("file", new Blob([options.file.content]), options.file.name);
  }
  return new Request(url, { method: "POST", headers, body: form });
}

function createFakeProvider(): PaymentProvider & { setEvent(event: VerifiedPaymentEvent): void } {
  let event: VerifiedPaymentEvent | null = null;
  let counter = 0;
  return {
    id: "fake",
    enabled: true,
    reason: null,
    async createIntent() {
      counter += 1;
      const providerReference = `fake-ref-${counter}`;
      return { providerReference, redirectUrl: `https://pay.example/checkout/${providerReference}` };
    },
    async verifyWebhook() {
      if (!event) throw new Error("no event configured");
      return event;
    },
    setEvent(next) {
      event = next;
    },
  };
}

beforeAll(async () => {
  tempRoot = await mkdtemp(path.join(tmpdir(), "kodra-deliverables-"));
  previousRoot = process.env.DELIVERABLES_ROOT;
  previousSecret = process.env.DOWNLOAD_SIGNING_SECRET;
  process.env.DELIVERABLES_ROOT = tempRoot;
  process.env.DOWNLOAD_SIGNING_SECRET = "test-download-signing-secret";
  const db = await getDb();
  await seedDatabase(db);
});

beforeEach(() => {
  sessionJar.values.clear();
});

afterAll(async () => {
  await resetDbForTests();
  if (previousRoot === undefined) delete process.env.DELIVERABLES_ROOT;
  else process.env.DELIVERABLES_ROOT = previousRoot;
  if (previousSecret === undefined) delete process.env.DOWNLOAD_SIGNING_SECRET;
  else process.env.DOWNLOAD_SIGNING_SECRET = previousSecret;
  await rm(tempRoot, { recursive: true, force: true });
});

describe("deliverables repository", () => {
  it("برای سفارش پرداخت‌نشده تحویل ساخته نمی‌شود و برای سفارش پرداخت‌شده ساخت idempotent است", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [{ productId: "digital-store-pro", quantity: 1 }],
    });

    await expect(createDeliverablesForOrder(order.id)).rejects.toMatchObject({
      name: "DeliverableWriteError",
      status: 409,
      code: "ORDER_NOT_PAID",
    });
    await expect(createDeliverablesForOrder("no-such-order")).rejects.toMatchObject({
      status: 404,
      code: "ORDER_NOT_FOUND",
    });

    await setOrderStatus(order.id, "paid");
    const first = await createDeliverablesForOrder(order.id);
    expect(first.map((item) => item.type).sort()).toEqual(["file", "license"]);
    for (const item of first) {
      expect(item.orderId).toBe(order.id);
      expect(item.productId).toBe("digital-store-pro");
      expect(item.status).toBe("pending");
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.filePath).toBeNull();
      expect(item.licenseKey).toBeNull();
    }

    const second = await createDeliverablesForOrder(order.id);
    expect(second).toEqual([]);
    const listed = await listDeliverablesForOrder(order.id);
    expect(listed).toHaveLength(2);

    const { order: serviceOrder } = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
    });
    await setOrderStatus(serviceOrder.id, "paid");
    const serviceDeliverables = await createDeliverablesForOrder(serviceOrder.id);
    expect(serviceDeliverables.map((item) => item.type)).toEqual(["service"]);
  });
});

describe("signed download url", () => {
  it("امضای HMAC لینک دانلود معتبر است و دستکاری/انقضا تشخیص داده می‌شود", () => {
    const { url, expiresAt } = buildDownloadUrl("dl-test");
    expect(url).toContain("/api/deliverables/dl-test/download?expires=");
    const parsed = new URL(url, ORIGIN);
    const token = parsed.searchParams.get("token") ?? "";
    expect(token).toMatch(/^[a-f0-9]{64}$/);

    expect(verifyDownloadToken("dl-test", expiresAt, token)).toBe(true);
    expect(verifyDownloadToken("dl-other", expiresAt, token)).toBe(false);
    expect(verifyDownloadToken("dl-test", expiresAt + 1, token)).toBe(false);
    expect(verifyDownloadToken("dl-test", expiresAt, "0".repeat(token.length))).toBe(false);
    expect(verifyDownloadToken("dl-test", expiresAt, "short")).toBe(false);

    expect(isDownloadExpired(expiresAt)).toBe(false);
    expect(isDownloadExpired(Math.floor(Date.now() / 1000) - 1)).toBe(true);

    const past = Math.floor(Date.now() / 1000) - 10;
    const pastToken = signDownloadToken("dl-test", past);
    expect(verifyDownloadToken("dl-test", past, pastToken)).toBe(true);
    expect(isDownloadExpired(past)).toBe(true);
    expect(DEFAULT_DOWNLOAD_TTL_SECONDS).toBe(3600);
  });
});

describe("deliverables API", () => {
  it("فهرست تحویل‌ها فقط برای مالک/مدیر است و لینک و کلید فقط پس از آماده‌سازی نمایش داده می‌شود", async () => {
    const order = await createPaidOrder("digital-store-pro");
    const created = await createDeliverablesForOrder(order.id);
    const fileDeliverable = created.find((item) => item.type === "file")!;
    const licenseDeliverable = created.find((item) => item.type === "license")!;
    const listCtx = contextFor(order.id);
    const listRequest = () => makeRequest(`/api/orders/${order.id}/deliverables`);

    expect((await orderDeliverablesGET(listRequest(), listCtx)).status).toBe(401);

    await loginAs(BUYER.identifier, BUYER.password);
    const ownerRes = await orderDeliverablesGET(listRequest(), listCtx);
    expect(ownerRes.status).toBe(200);
    const ownerBody = await ownerRes.json();
    expect(ownerBody).toMatchObject({ ok: true, orderId: order.id });
    expect(ownerBody.deliverables).toHaveLength(2);
    for (const item of ownerBody.deliverables) {
      expect(item.status).toBe("pending");
      expect(item.downloadUrl).toBeNull();
      expect(item.filePath).toBeNull();
      expect(item.licenseKey).toBeNull();
    }

    // خریدار اجازه مدیریت تحویل را ندارد
    const licensePatchRequest = () =>
      makeRequest(`/api/admin/deliverables/${licenseDeliverable.id}`, {
        method: "PATCH",
        body: { action: "attach", licenseKey: "KODRA-AAAA-BBBB-CCCC" },
      });
    expect((await adminDeliverablePATCH(licensePatchRequest(), contextFor(licenseDeliverable.id))).status).toBe(403);

    await loginAs(ADMIN.identifier, ADMIN.password);
    const badOrigin = await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${licenseDeliverable.id}`, {
        method: "PATCH",
        origin: "http://evil.example",
        body: { action: "attach", licenseKey: "KODRA-AAAA-BBBB-CCCC" },
      }),
      contextFor(licenseDeliverable.id),
    );
    expect(badOrigin.status).toBe(403);

    const attachLicense = await adminDeliverablePATCH(licensePatchRequest(), contextFor(licenseDeliverable.id));
    expect(attachLicense.status).toBe(200);
    const attachLicenseBody = await attachLicense.json();
    expect(attachLicenseBody.deliverable).toMatchObject({
      id: licenseDeliverable.id,
      status: "available",
      licenseKey: "KODRA-AAAA-BBBB-CCCC",
    });
    expect(await countAudit("deliverable.attach", licenseDeliverable.id)).toBe(1);

    // مورد فایل بدون مسیر فایل پذیرفته نمی‌شود
    const fileCtx = contextFor(fileDeliverable.id);
    const badAttach = await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${fileDeliverable.id}`, {
        method: "PATCH",
        body: { action: "attach", licenseKey: "not-a-file" },
      }),
      fileCtx,
    );
    expect(badAttach.status).toBe(400);

    await mkdir(tempRoot, { recursive: true });
    await writeFile(path.join(tempRoot, "sample-guide.pdf"), "KODRA-PDF-CONTENT", "utf8");
    const attachFile = await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${fileDeliverable.id}`, {
        method: "PATCH",
        body: { action: "attach", filePath: "sample-guide.pdf" },
      }),
      fileCtx,
    );
    expect(attachFile.status).toBe(200);
    const attachFileBody = await attachFile.json();
    expect(attachFileBody.deliverable).toMatchObject({
      id: fileDeliverable.id,
      status: "available",
      filePath: "sample-guide.pdf",
    });
    expect(await countAudit("deliverable.attach", fileDeliverable.id)).toBe(1);

    // مدیر هم می‌تواند فهرست را ببیند
    expect((await orderDeliverablesGET(listRequest(), listCtx)).status).toBe(200);

    await loginAs(BUYER.identifier, BUYER.password);
    const ownerAfterRes = await orderDeliverablesGET(listRequest(), listCtx);
    expect(ownerAfterRes.status).toBe(200);
    const ownerAfter = await ownerAfterRes.json();
    const licenseView = ownerAfter.deliverables.find((item: { id: string }) => item.id === licenseDeliverable.id);
    expect(licenseView).toMatchObject({ status: "available", licenseKey: "KODRA-AAAA-BBBB-CCCC" });
    const fileView = ownerAfter.deliverables.find((item: { id: string }) => item.id === fileDeliverable.id);
    expect(fileView.status).toBe("available");
    expect(fileView.filePath).toBeNull();
    expect(fileView.downloadUrl).toMatch(/^\/api\/deliverables\/.+\/download\?expires=\d+&token=[a-f0-9]{64}$/);
    expect(typeof fileView.downloadExpiresAt).toBe("string");

    // فروشنده (کاربر دیگر) به فهرست دسترسی ندارد
    await loginAs(SELLER.identifier, SELLER.password);
    expect((await orderDeliverablesGET(listRequest(), listCtx)).status).toBe(404);
  });

  it("مدیریت تحویل: احراز هویت، بدنه نامعتبر و شناسه ناموجود", async () => {
    await loginAs(BUYER.identifier, BUYER.password);
    const buyerPatch = await adminDeliverablePATCH(
      makeRequest("/api/admin/deliverables/dl-x", { method: "PATCH", body: { action: "revoke" } }),
      contextFor("dl-x"),
    );
    expect(buyerPatch.status).toBe(403);

    sessionJar.values.clear();
    const anonPatch = await adminDeliverablePATCH(
      makeRequest("/api/admin/deliverables/dl-x", { method: "PATCH", body: { action: "revoke" } }),
      contextFor("dl-x"),
    );
    expect(anonPatch.status).toBe(401);

    await loginAs(ADMIN.identifier, ADMIN.password);
    const invalidBody = await adminDeliverablePATCH(
      makeRequest("/api/admin/deliverables/dl-x", {
        method: "PATCH",
        body: { action: "attach" },
      }),
      contextFor("dl-x"),
    );
    expect(invalidBody.status).toBe(400);

    const unknown = await adminDeliverablePATCH(
      makeRequest("/api/admin/deliverables/dl-missing", {
        method: "PATCH",
        body: { action: "revoke" },
      }),
      contextFor("dl-missing"),
    );
    expect(unknown.status).toBe(404);
  });

  it("دانلود با لینک موقت: موفق، دستکاری، انقضا، نوع نامعتبر و فایل غایب", async () => {
    const order = await createPaidOrder("digital-store-pro");
    const created = await createDeliverablesForOrder(order.id);
    const fileDeliverable = created.find((item) => item.type === "file")!;
    const licenseDeliverable = created.find((item) => item.type === "license")!;

    await mkdir(tempRoot, { recursive: true });
    await writeFile(path.join(tempRoot, "guide.bin"), "HELLO-DELIVERABLE", "utf8");

    await loginAs(ADMIN.identifier, ADMIN.password);
    expect(
      (
        await adminDeliverablePATCH(
          makeRequest(`/api/admin/deliverables/${fileDeliverable.id}`, {
            method: "PATCH",
            body: { action: "attach", filePath: "guide.bin" },
          }),
          contextFor(fileDeliverable.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await adminDeliverablePATCH(
          makeRequest(`/api/admin/deliverables/${licenseDeliverable.id}`, {
            method: "PATCH",
            body: { action: "attach", licenseKey: "KODRA-LICENSE-KEY" },
          }),
          contextFor(licenseDeliverable.id),
        )
      ).status,
    ).toBe(200);

    const { url, expiresAt } = buildDownloadUrl(fileDeliverable.id);
    const downloadPath = localPath(url);

    // بدون نشست کاربر و فقط با لینک امضاشده
    const ok = await downloadGET(makeRequest(downloadPath, { origin: null }), contextFor(fileDeliverable.id));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("application/octet-stream");
    expect(ok.headers.get("cache-control")).toBe("private, no-store");
    expect(ok.headers.get("x-content-type-options")).toBe("nosniff");
    expect(ok.headers.get("content-disposition")).toContain("attachment");
    expect(await ok.text()).toBe("HELLO-DELIVERABLE");
    expect(await countAudit("deliverable.download", fileDeliverable.id)).toBe(1);

    const delivered = await listDeliverablesForOrder(order.id);
    expect(delivered.find((item) => item.id === fileDeliverable.id)?.status).toBe("delivered");

    // توکن دستکاری‌شده/شناسه اشتباه/بدون توکن
    const tampered = await downloadGET(
      makeRequest(`/api/deliverables/${fileDeliverable.id}/download?expires=${expiresAt}&token=${"0".repeat(64)}`, {
        origin: null,
      }),
      contextFor(fileDeliverable.id),
    );
    expect(tampered.status).toBe(400);
    expect((await tampered.json()).code).toBe("DOWNLOAD_TOKEN_INVALID");

    const wrongId = await downloadGET(
      makeRequest(downloadPath, { origin: null }),
      contextFor(licenseDeliverable.id),
    );
    expect(wrongId.status).toBe(400);

    const noToken = await downloadGET(
      makeRequest(`/api/deliverables/${fileDeliverable.id}/download`, { origin: null }),
      contextFor(fileDeliverable.id),
    );
    expect(noToken.status).toBe(400);

    // امضای معتبر ولی منقضی‌شده
    const past = Math.floor(Date.now() / 1000) - 10;
    const expiredToken = signDownloadToken(fileDeliverable.id, past);
    const expired = await downloadGET(
      makeRequest(`/api/deliverables/${fileDeliverable.id}/download?expires=${past}&token=${expiredToken}`, {
        origin: null,
      }),
      contextFor(fileDeliverable.id),
    );
    expect(expired.status).toBe(410);
    expect((await expired.json()).code).toBe("DOWNLOAD_TOKEN_EXPIRED");

    // لایسنس قابل دانلود به‌صورت فایل نیست
    expect(licenseDeliverable.type).toBe("license");
    const licenseUrl = buildDownloadUrl(licenseDeliverable.id);
    const licenseDownload = await downloadGET(
      makeRequest(localPath(licenseUrl.url), { origin: null }),
      contextFor(licenseDeliverable.id),
    );
    expect(licenseDownload.status).toBe(404);
    expect((await licenseDownload.json()).code).toBe("DELIVERABLE_NOT_DOWNLOADABLE");

    // فایل ثبت‌شده ولی غایب روی دیسک
    const { order: ghostOrder } = await createOrderForUser("u-sara", {
      items: [{ productId: "admin-dashboard-kit", quantity: 1 }],
    });
    await setOrderStatus(ghostOrder.id, "paid");
    const ghost = (await createDeliverablesForOrder(ghostOrder.id)).find((item) => item.type === "file")!;
    await loginAs(ADMIN.identifier, ADMIN.password);
    expect(
      (
        await adminDeliverablePATCH(
          makeRequest(`/api/admin/deliverables/${ghost.id}`, {
            method: "PATCH",
            body: { action: "attach", filePath: "ghost-file.pdf" },
          }),
          contextFor(ghost.id),
        )
      ).status,
    ).toBe(200);
    const ghostUrl = buildDownloadUrl(ghost.id);
    const missing = await downloadGET(
      makeRequest(localPath(ghostUrl.url), { origin: null }),
      contextFor(ghost.id),
    );
    expect(missing.status).toBe(404);
    expect((await missing.json()).code).toBe("DELIVERABLE_FILE_MISSING");
  });

  it("لغو تحویل، مسیر ناامن و سفارش غیرپرداخت‌شده دانلود را مسدود می‌کنند", async () => {
    const order = await createPaidOrder("digital-store-pro");
    const created = await createDeliverablesForOrder(order.id);
    const fileDeliverable = created.find((item) => item.type === "file")!;
    const licenseDeliverable = created.find((item) => item.type === "license")!;

    await mkdir(tempRoot, { recursive: true });
    await writeFile(path.join(tempRoot, "secret.txt"), "SECRET-CONTENT", "utf8");

    await loginAs(ADMIN.identifier, ADMIN.password);
    await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${fileDeliverable.id}`, {
        method: "PATCH",
        body: { action: "attach", filePath: "secret.txt" },
      }),
      contextFor(fileDeliverable.id),
    );
    await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${licenseDeliverable.id}`, {
        method: "PATCH",
        body: { action: "attach", licenseKey: "KODRA-SECRET-KEY" },
      }),
      contextFor(licenseDeliverable.id),
    );

    const fileUrl = buildDownloadUrl(fileDeliverable.id);
    const filePath = localPath(fileUrl.url);

    // سفارش غیرپرداخت‌شده: لینک معتبر هم کار نمی‌کند
    await setOrderStatus(order.id, "cancelled");
    const notPaid = await downloadGET(makeRequest(filePath, { origin: null }), contextFor(fileDeliverable.id));
    expect(notPaid.status).toBe(403);
    expect((await notPaid.json()).code).toBe("ORDER_NOT_PAID");
    await setOrderStatus(order.id, "paid");

    // مسیر خارج از ریشه مجاز نیست
    const { order: traversalOrder } = await createOrderForUser("u-sara", {
      items: [{ productId: "admin-dashboard-kit", quantity: 1 }],
    });
    await setOrderStatus(traversalOrder.id, "paid");
    const traversal = (await createDeliverablesForOrder(traversalOrder.id)).find((item) => item.type === "file")!;
    await loginAs(ADMIN.identifier, ADMIN.password);
    expect(
      (
        await adminDeliverablePATCH(
          makeRequest(`/api/admin/deliverables/${traversal.id}`, {
            method: "PATCH",
            body: { action: "attach", filePath: "../outside.txt" },
          }),
          contextFor(traversal.id),
        )
      ).status,
    ).toBe(200);
    const traversalUrl = buildDownloadUrl(traversal.id);
    const blockedPath = await downloadGET(
      makeRequest(localPath(traversalUrl.url), { origin: null }),
      contextFor(traversal.id),
    );
    expect(blockedPath.status).toBe(400);
    expect((await blockedPath.json()).code).toBe("DELIVERABLE_PATH_INVALID");

    // لغو تحویل: دانلود 410 و فهرست خریدار دیگر کلید/لینک را نشان نمی‌دهد
    const revoke = await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${fileDeliverable.id}`, {
        method: "PATCH",
        body: { action: "revoke" },
      }),
      contextFor(fileDeliverable.id),
    );
    expect(revoke.status).toBe(200);
    expect((await revoke.json()).deliverable.status).toBe("revoked");
    expect(await countAudit("deliverable.revoke", fileDeliverable.id)).toBe(1);

    const revokedDownload = await downloadGET(makeRequest(filePath, { origin: null }), contextFor(fileDeliverable.id));
    expect(revokedDownload.status).toBe(410);
    expect((await revokedDownload.json()).code).toBe("DELIVERABLE_REVOKED");

    await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${licenseDeliverable.id}`, {
        method: "PATCH",
        body: { action: "revoke" },
      }),
      contextFor(licenseDeliverable.id),
    );

    await loginAs(BUYER.identifier, BUYER.password);
    const ownerRes = await orderDeliverablesGET(
      makeRequest(`/api/orders/${order.id}/deliverables`),
      contextFor(order.id),
    );
    expect(ownerRes.status).toBe(200);
    const ownerBody = await ownerRes.json();
    for (const item of ownerBody.deliverables) {
      expect(item.status).toBe("revoked");
      expect(item.licenseKey).toBeNull();
      expect(item.filePath).toBeNull();
      expect(item.downloadUrl).toBeNull();
      expect(item.serviceNote).toBeNull();
    }
  });

  it("آپلود فایل تحویل: RBAC، Origin، نوع محتوا، فیلد نامعتبر، سقف حجم و شناسه ناموجود", async () => {
    const order = await createPaidOrder("digital-store-pro");
    const created = await createDeliverablesForOrder(order.id);
    const fileDeliverable = created.find((item) => item.type === "file")!;
    const licenseDeliverable = created.find((item) => item.type === "license")!;
    const ctx = contextFor(fileDeliverable.id);
    const sample = { file: { name: "guide.txt", content: "GUIDE" } };

    // بدون نشست
    expect((await adminDeliverableUploadPOST(makeUploadRequest(fileDeliverable.id, sample), ctx)).status).toBe(401);

    // خریدار اجازه آپلود ندارد
    await loginAs(BUYER.identifier, BUYER.password);
    expect((await adminDeliverableUploadPOST(makeUploadRequest(fileDeliverable.id, sample), ctx)).status).toBe(403);

    await loginAs(ADMIN.identifier, ADMIN.password);

    // Origin ناهمسان
    const badOrigin = await adminDeliverableUploadPOST(
      makeUploadRequest(fileDeliverable.id, { ...sample, origin: "http://evil.example" }),
      ctx,
    );
    expect(badOrigin.status).toBe(403);

    // Content-Type غیر multipart
    const badType = await adminDeliverableUploadPOST(
      makeUploadRequest(fileDeliverable.id, { origin: ORIGIN, jsonBody: JSON.stringify({ file: "x" }) }),
      ctx,
    );
    expect(badType.status).toBe(415);

    // فیلد file متنی است نه فایل
    const textForm = new FormData();
    textForm.append("file", "just-text");
    const textField = await adminDeliverableUploadPOST(
      new Request(`${ORIGIN}/api/admin/deliverables/${fileDeliverable.id}/upload`, {
        method: "POST",
        headers: { origin: ORIGIN, "x-forwarded-host": "localhost:3000" },
        body: textForm,
      }),
      ctx,
    );
    expect(textField.status).toBe(400);
    expect((await textField.json()).code).toBe("FILE_REQUIRED");

    // فرم بدون فیلد فایل
    const emptyForm = await adminDeliverableUploadPOST(
      new Request(`${ORIGIN}/api/admin/deliverables/${fileDeliverable.id}/upload`, {
        method: "POST",
        headers: { origin: ORIGIN, "x-forwarded-host": "localhost:3000" },
        body: new FormData(),
      }),
      ctx,
    );
    expect(emptyForm.status).toBe(400);
    expect((await emptyForm.json()).code).toBe("FILE_REQUIRED");

    // فایل خالی
    const emptyFile = await adminDeliverableUploadPOST(
      makeUploadRequest(fileDeliverable.id, { file: { name: "empty.txt", content: "" } }),
      ctx,
    );
    expect(emptyFile.status).toBe(400);
    expect((await emptyFile.json()).code).toBe("FILE_EMPTY");

    // سقف حجم بر اساس Content-Length (قبل از خواندن بدنه)
    const declared = new Request(`${ORIGIN}/api/admin/deliverables/${fileDeliverable.id}/upload`, {
      method: "POST",
      headers: {
        origin: ORIGIN,
        "x-forwarded-host": "localhost:3000",
        "content-type": "multipart/form-data; boundary=kodra",
        "content-length": String(MAX_DELIVERABLE_FILE_BYTES * 2),
      },
      body: "--kodra--",
    });
    const tooLarge = await adminDeliverableUploadPOST(declared, ctx);
    expect(tooLarge.status).toBe(413);
    expect((await tooLarge.json()).error).toBeTruthy();

    // شناسه ناموجود
    const unknown = await adminDeliverableUploadPOST(makeUploadRequest("dl-missing", sample), contextFor("dl-missing"));
    expect(unknown.status).toBe(404);

    // مورد غیر فایل (لایسنس)
    const nonFile = await adminDeliverableUploadPOST(
      makeUploadRequest(licenseDeliverable.id, sample),
      contextFor(licenseDeliverable.id),
    );
    expect(nonFile.status).toBe(409);
    expect((await nonFile.json()).code).toBe("DELIVERABLE_NOT_FILE");

    // هیچ موردی در این خطاها تغییر نکرده و Audit ثبت نشده است
    const stillPending = await listDeliverablesForOrder(order.id);
    expect(stillPending.find((item) => item.id === fileDeliverable.id)?.status).toBe("pending");
    expect(stillPending.find((item) => item.id === fileDeliverable.id)?.filePath).toBeNull();
    expect(await countAudit("deliverable.upload", fileDeliverable.id)).toBe(0);
  });

  it("آپلود ادمین: ذخیره امن، دانلود خریدار، جایگزینی، لغو و Audit", async () => {
    const order = await createPaidOrder("digital-store-pro");
    const created = await createDeliverablesForOrder(order.id);
    const fileDeliverable = created.find((item) => item.type === "file")!;
    const ctx = contextFor(fileDeliverable.id);

    await loginAs(ADMIN.identifier, ADMIN.password);

    // نام ناامن: تلاش برای traversal و کاراکترهای غیرمجاز ویندوز
    const unsafeName = "../../evil\\..\\report<1>:*.txt";
    const firstContent = "KODRA-FIRST-CONTENT-123";
    const upload1 = await adminDeliverableUploadPOST(
      makeUploadRequest(fileDeliverable.id, { file: { name: unsafeName, content: firstContent } }),
      ctx,
    );
    expect(upload1.status).toBe(200);
    const body1 = await upload1.json();
    expect(body1.ok).toBe(true);
    expect(body1.deliverable).toMatchObject({ id: fileDeliverable.id, status: "available" });
    const firstPath: string = body1.deliverable.filePath;
    expect(firstPath).toMatch(new RegExp(`^uploads/${fileDeliverable.id}/[a-f0-9]{16}/`));
    expect(firstPath).not.toContain("..");
    expect(firstPath.endsWith(sanitizeUploadFileName(unsafeName))).toBe(true);
    expect(await readFile(path.join(tempRoot, firstPath), "utf8")).toBe(firstContent);
    expect(await countAudit("deliverable.upload", fileDeliverable.id)).toBe(1);

    // خریدار فایل را می‌بیند و دانلود می‌کند
    await loginAs(BUYER.identifier, BUYER.password);
    const listRes = await orderDeliverablesGET(
      makeRequest(`/api/orders/${order.id}/deliverables`),
      contextFor(order.id),
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    const view = listBody.deliverables.find((item: { id: string }) => item.id === fileDeliverable.id);
    expect(view).toMatchObject({ status: "available", filePath: null });
    expect(view.downloadUrl).toMatch(/^\/api\/deliverables\/.+\/download\?expires=\d+&token=[a-f0-9]{64}$/);

    const download = await downloadGET(makeRequest(localPath(view.downloadUrl), { origin: null }), ctx);
    expect(download.status).toBe(200);
    expect(await download.text()).toBe(firstContent);
    expect(download.headers.get("content-disposition")).toContain("attachment;");
    expect(download.headers.get("content-disposition")).toContain("filename*=UTF-8''");
    expect(download.headers.get("cache-control")).toBe("private, no-store");
    expect(download.headers.get("x-content-type-options")).toBe("nosniff");

    // پس از دانلود مشتری، مورد delivered می‌شود و جایگزینی مجاز نیست
    await loginAs(ADMIN.identifier, ADMIN.password);
    const afterDelivered = await adminDeliverableUploadPOST(
      makeUploadRequest(fileDeliverable.id, { file: { name: "second.txt", content: "SECOND" } }),
      ctx,
    );
    expect(afterDelivered.status).toBe(409);
    expect((await afterDelivered.json()).code).toBe("DELIVERABLE_DELIVERED");
    expect(await readFile(path.join(tempRoot, firstPath), "utf8")).toBe(firstContent);

    // سفارش دیگر برای بررسی جایگزینی در وضعیت available
    const replacementOrder = await createPaidOrder("admin-dashboard-kit");
    const replacement = (await createDeliverablesForOrder(replacementOrder.id)).find(
      (item) => item.type === "file",
    )!;
    const rctx = contextFor(replacement.id);

    const upA = await adminDeliverableUploadPOST(
      makeUploadRequest(replacement.id, { file: { name: "first-version.txt", content: "VERSION-ONE" } }),
      rctx,
    );
    expect(upA.status).toBe(200);
    const pathA: string = (await upA.json()).deliverable.filePath;
    expect(await readFile(path.join(tempRoot, pathA), "utf8")).toBe("VERSION-ONE");

    const upB = await adminDeliverableUploadPOST(
      makeUploadRequest(replacement.id, { file: { name: "دوم-نسخه.txt", content: "VERSION-TWO" } }),
      rctx,
    );
    expect(upB.status).toBe(200);
    const pathB: string = (await upB.json()).deliverable.filePath;
    expect(pathB).not.toBe(pathA);
    expect(pathB).toMatch(new RegExp(`^uploads/${replacement.id}/[a-f0-9]{16}/`));
    expect(pathB.endsWith(sanitizeUploadFileName("دوم-نسخه.txt"))).toBe(true);
    expect(await readFile(path.join(tempRoot, pathB), "utf8")).toBe("VERSION-TWO");
    await expect(stat(path.join(tempRoot, pathA))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(access(path.dirname(path.join(tempRoot, pathA)))).rejects.toThrow();
    expect(await countAudit("deliverable.upload", replacement.id)).toBe(2);

    // لغو تحویل: آپلود بعدی رد می‌شود و فایل فعلی دست‌نخورده می‌ماند
    const revoke = await adminDeliverablePATCH(
      makeRequest(`/api/admin/deliverables/${replacement.id}`, {
        method: "PATCH",
        body: { action: "revoke" },
      }),
      rctx,
    );
    expect(revoke.status).toBe(200);

    const afterRevoke = await adminDeliverableUploadPOST(
      makeUploadRequest(replacement.id, { file: { name: "third.txt", content: "VERSION-THREE" } }),
      rctx,
    );
    expect(afterRevoke.status).toBe(409);
    expect((await afterRevoke.json()).code).toBe("DELIVERABLE_REVOKED");
    expect(await readFile(path.join(tempRoot, pathB), "utf8")).toBe("VERSION-TWO");
    expect(await countAudit("deliverable.upload", replacement.id)).toBe(2);
  });
});

describe("deliverables storage helpers", () => {
  it("resolveWithinRoot مسیرهای مجاز را برمی‌گرداند و traversal/مطلق/ریشه را رد می‌کند", () => {
    expect(resolveWithinRoot(tempRoot, "uploads/a.txt")).toBe(path.resolve(tempRoot, "uploads", "a.txt"));
    expect(resolveWithinRoot(tempRoot, "../outside.txt")).toBeNull();
    expect(resolveWithinRoot(tempRoot, "uploads/../../outside.txt")).toBeNull();
    expect(resolveWithinRoot(tempRoot, path.join(tempRoot, "a.txt"))).toBeNull();
    expect(resolveWithinRoot(tempRoot, "")).toBeNull();
    expect(resolveWithinRoot(tempRoot, ".")).toBeNull();
  });

  it("sanitizeUploadFileName نام فایل را امن می‌کند", () => {
    expect(sanitizeUploadFileName("../../secret.txt")).toBe("secret.txt");
    expect(sanitizeUploadFileName('a<b>c:d"e|f?g*h.txt')).toBe("a-b-c-d-e-f-g-h.txt");
    expect(sanitizeUploadFileName("con.txt")).toBe("file-con.txt");
    expect(sanitizeUploadFileName("...")).toBe("file.bin");
    expect(sanitizeUploadFileName("")).toBe("file.bin");
    expect(sanitizeUploadFileName("  راهنمای نصب نسخه ۲.pdf  ")).toBe("راهنمای نصب نسخه ۲.pdf");
    expect(sanitizeUploadFileName("x".repeat(300))).toHaveLength(120);
  });

  it("isUploadPath فقط مسیرهای واقعی داخل uploads را می‌پذیرد", () => {
    expect(isUploadPath("uploads/dl-1/token/file.txt")).toBe(true);
    expect(isUploadPath("uploads/../secret.txt")).toBe(false);
    expect(isUploadPath("secret.txt")).toBe(false);
    expect(isUploadPath(null)).toBe(false);
  });

  it("ذخیره و حذف فایل آپلودشده: نام یکتا، محتوای صحیح، پاک‌سازی پوشه خالی و محدود به uploads", async () => {
    const deliverableId = "dl-storage-1";
    const firstBytes = new TextEncoder().encode("GUIDE-BYTES");
    const stored = await storeUploadedDeliverableFile(deliverableId, "../Guide Final.PDF", firstBytes);
    expect(stored.filePath).toMatch(/^uploads\/dl-storage-1\/[a-f0-9]{16}\/Guide Final\.PDF$/);
    expect(stored.bytes).toBe(firstBytes.byteLength);
    expect(await readFile(stored.absolutePath, "utf8")).toBe("GUIDE-BYTES");

    // دو ذخیره با نام یکسان مسیر یکسان نمی‌سازند
    const second = await storeUploadedDeliverableFile(
      deliverableId,
      "Guide Final.PDF",
      new TextEncoder().encode("SECOND"),
    );
    expect(second.filePath).not.toBe(stored.filePath);

    await removeUploadedDeliverableFile(stored.filePath);
    await expect(stat(stored.absolutePath)).rejects.toMatchObject({ code: "ENOENT" });
    await expect(access(path.dirname(stored.absolutePath))).rejects.toThrow();
    // فایل ذخیره دیگر دست‌نخورده می‌ماند
    expect((await stat(second.absolutePath)).isFile()).toBe(true);

    await removeUploadedDeliverableFile(second.filePath);
    await expect(stat(path.join(tempRoot, "uploads", deliverableId))).rejects.toMatchObject({ code: "ENOENT" });

    // مسیر خارج از uploads حذف نمی‌شود
    const outside = path.join(tempRoot, "keep-me.txt");
    await writeFile(outside, "KEEP", "utf8");
    await removeUploadedDeliverableFile("keep-me.txt");
    expect(await readFile(outside, "utf8")).toBe("KEEP");

    await expect(
      storeUploadedDeliverableFile("../escape", "a.txt", new Uint8Array([1])),
    ).rejects.toThrow();
  });
});

describe("uploadDeliverableFileAsAdmin", () => {
  it("فایل خالی و بیش از سقف حجم را رد می‌کند و برای مورد غیر فایل/ناموجود خطای مناسب می‌دهد", async () => {
    const order = await createPaidOrder("digital-store-pro");
    const created = await createDeliverablesForOrder(order.id);
    const fileDeliverable = created.find((item) => item.type === "file")!;
    const licenseDeliverable = created.find((item) => item.type === "license")!;

    await expect(
      uploadDeliverableFileAsAdmin(fileDeliverable.id, { originalName: "empty.txt", bytes: new Uint8Array(0), size: 0 }),
    ).rejects.toMatchObject({ name: "DeliverableWriteError", status: 400, code: "FILE_EMPTY" });

    await expect(
      uploadDeliverableFileAsAdmin(fileDeliverable.id, {
        originalName: "big.bin",
        bytes: new Uint8Array([1, 2, 3]),
        size: MAX_DELIVERABLE_FILE_BYTES + 1,
      }),
    ).rejects.toMatchObject({ name: "DeliverableWriteError", status: 413, code: "FILE_TOO_LARGE" });

    expect(
      await uploadDeliverableFileAsAdmin("dl-missing", {
        originalName: "a.txt",
        bytes: new Uint8Array([1]),
        size: 1,
      }),
    ).toBeNull();

    await expect(
      uploadDeliverableFileAsAdmin(licenseDeliverable.id, {
        originalName: "a.txt",
        bytes: new Uint8Array([1]),
        size: 1,
      }),
    ).rejects.toMatchObject({ name: "DeliverableWriteError", status: 409, code: "DELIVERABLE_NOT_FILE" });

    // هیچ فایلی برای این موارد ذخیره نشده و وضعیت تغییر نکرده است
    await expect(stat(path.join(tempRoot, "uploads", fileDeliverable.id))).rejects.toMatchObject({ code: "ENOENT" });
    const after = await listDeliverablesForOrder(order.id);
    expect(after.find((item) => item.id === fileDeliverable.id)?.status).toBe("pending");
    expect(after.find((item) => item.id === fileDeliverable.id)?.filePath).toBeNull();
  });
});

describe("payment integration", () => {
  it("پرداخت موفق با provider شبیه‌ساز تحویل‌های سفارش را می‌سازد", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [{ productId: "digital-store-pro", quantity: 1 }],
    });
    const provider = createFakeProvider();
    const started = await startOrderPaymentForUser(order.id, "u-sara", {
      provider,
      returnUrl: `${ORIGIN}/orders/${order.id}`,
    });
    expect(started?.intent.status).toBe("pending");
    const intent = started!.intent;
    expect(await listDeliverablesForOrder(order.id)).toEqual([]);

    provider.setEvent({
      provider: provider.id,
      eventId: `evt-paid-${order.id}`,
      type: "payment.paid",
      providerReference: intent.providerReference ?? "",
      amount: intent.amount,
      currency: intent.currency,
    });
    const result = await handlePaymentWebhook(provider, {
      headers: new Headers(),
      rawBody: "{}",
      requestUrl: `${ORIGIN}/api/payments/webhook/fake`,
      ip: "203.0.113.5",
    });
    expect(result.processed).toBe(true);
    expect((await getOrderById(order.id))?.status).toBe("paid");

    const deliverables = await listDeliverablesForOrder(order.id);
    expect(deliverables.map((item) => item.type).sort()).toEqual(["file", "license"]);
    for (const item of deliverables) {
      expect(item.status).toBe("pending");
      expect(item.orderId).toBe(order.id);
    }
  });
});
