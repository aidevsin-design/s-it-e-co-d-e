import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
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
