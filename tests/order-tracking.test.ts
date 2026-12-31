import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as trackPOST } from "@/app/api/orders/track/route";
import { getDb, resetDbForTests } from "@/lib/db";
import { seedDatabase } from "@/lib/db/seed";
import { resetRateLimitForTests } from "@/lib/rate-limit";
import {
  createOrderForUser,
  normalizeOrderNumber,
  trackOrderByNumberAndContact,
} from "@/lib/repositories/orders";

const ORIGIN = "http://localhost:3000";
const BUYER_EMAIL = "sara.mohammadi@example.com";
const BUYER_PHONE = "09123456789";

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `203.0.113.${ipCounter}`;
}

function makeRequest(
  path: string,
  options: {
    body?: unknown;
    rawBody?: string;
    origin?: string | null;
    headers?: Record<string, string>;
  } = {},
): Request {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  const rawBody = options.rawBody ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined);
  if (rawBody !== undefined && !headers["content-type"]) headers["content-type"] = "application/json";
  if (!headers["x-forwarded-for"]) headers["x-forwarded-for"] = nextIp();
  if (options.origin !== null) headers.origin = options.origin ?? ORIGIN;
  headers["x-forwarded-host"] = "localhost:3000";
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers,
    body: rawBody,
  });
}

beforeAll(async () => {
  const db = await getDb();
  await seedDatabase(db);
});

beforeEach(() => {
  resetRateLimitForTests();
});

afterAll(async () => {
  await resetDbForTests();
});

describe("order number normalization", () => {
  it("normalizes user formats into KD-000000 and rejects invalid values", () => {
    expect(normalizeOrderNumber("KD-001001")).toBe("KD-001001");
    expect(normalizeOrderNumber("  kd-1001 ")).toBe("KD-001001");
    expect(normalizeOrderNumber("1001")).toBe("KD-001001");
    expect(normalizeOrderNumber("kd 42")).toBe("KD-000042");

    expect(normalizeOrderNumber("")).toBeNull();
    expect(normalizeOrderNumber("000")).toBeNull();
    expect(normalizeOrderNumber("KD-0")).toBeNull();
    expect(normalizeOrderNumber("KD-abc")).toBeNull();
    expect(normalizeOrderNumber("KD-1234567890")).toBeNull();
  });
});

describe("trackOrderByNumberAndContact", () => {
  it("requires the order number paired with the same order's email or phone", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
    });

    const byEmail = await trackOrderByNumberAndContact(order.orderNumber, BUYER_EMAIL.toUpperCase());
    expect(byEmail?.id).toBe(order.id);
    expect(byEmail?.orderNumber).toBe(order.orderNumber);
    expect(byEmail?.items).toHaveLength(1);

    const byPlainPhone = await trackOrderByNumberAndContact(order.orderNumber.toLowerCase(), BUYER_PHONE);
    expect(byPlainPhone?.id).toBe(order.id);

    const byIntlPhone = await trackOrderByNumberAndContact(order.orderNumber, "+98 912 345 6789");
    expect(byIntlPhone?.id).toBe(order.id);

    expect(await trackOrderByNumberAndContact(order.orderNumber, "other@example.com")).toBeNull();
    expect(await trackOrderByNumberAndContact(order.orderNumber, "09120000000")).toBeNull();
    expect(await trackOrderByNumberAndContact("KD-999999", BUYER_EMAIL)).toBeNull();
    expect(await trackOrderByNumberAndContact("not-a-number", BUYER_EMAIL)).toBeNull();
    expect(await trackOrderByNumberAndContact(order.orderNumber, "")).toBeNull();
  });

  it("does not match contact details from a different user's order", async () => {
    const { order } = await createOrderForUser("u-arash", {
      items: [{ productId: "tts-api", quantity: 1 }],
    });

    expect(await trackOrderByNumberAndContact(order.orderNumber, BUYER_EMAIL)).toBeNull();
    expect(await trackOrderByNumberAndContact(order.orderNumber, BUYER_PHONE)).toBeNull();
    expect(await trackOrderByNumberAndContact(order.orderNumber, "arash@devstudio.ir")).not.toBeNull();
  });
});

describe("POST /api/orders/track", () => {
  it("returns a minimal order view for a matching number and contact", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [
        { productId: "seo-api", quantity: 1 },
        { productId: "tts-api", quantity: 2 },
      ],
      notes: "یادداشت خصوصی مشتری",
    });

    const response = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: order.orderNumber, contact: BUYER_EMAIL },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");

    const text = await response.text();
    expect(text).not.toContain(BUYER_EMAIL);
    expect(text).not.toContain(BUYER_PHONE);
    expect(text).not.toContain("یادداشت خصوصی مشتری");
    expect(text).not.toContain('"userId"');
    expect(text).not.toContain('"productId"');
    expect(text).not.toContain("u-sara");

    const body = JSON.parse(text);
    expect(body.ok).toBe(true);
    expect(body.order.orderNumber).toBe(order.orderNumber);
    expect(body.order.status).toBe("pending_payment");
    expect(body.order.currency).toBe("IRT");
    expect(body.order.total).toBe(order.total);
    expect(body.order.items).toHaveLength(2);
    const singleItem = body.order.items.find((item: { quantity: number }) => item.quantity === 1);
    expect(singleItem).toMatchObject({
      productName: expect.any(Object),
      quantity: 1,
      unitPrice: expect.any(Number),
      lineTotal: expect.any(Number),
      delivery: expect.any(Array),
    });
    const doubleItem = body.order.items.find((item: { quantity: number }) => item.quantity === 2);
    expect(doubleItem.lineTotal).toBe(doubleItem.unitPrice * 2);
  });

  it("accepts a registered phone number and returns 404 for any mismatch", async () => {
    const { order } = await createOrderForUser("u-sara", {
      items: [{ productId: "seo-api", quantity: 1 }],
    });

    const ok = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: order.orderNumber, contact: "+989123456789" },
      }),
    );
    expect(ok.status).toBe(200);

    const mismatch = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: order.orderNumber, contact: "wrong@example.com" },
      }),
    );
    expect(mismatch.status).toBe(404);
    const mismatchBody = await mismatch.json();
    expect(mismatchBody.ok).toBe(false);
    expect(mismatchBody.error).toContain("پیدا نشد");

    const missingOrder = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: "KD-999999", contact: BUYER_EMAIL },
      }),
    );
    expect(missingOrder.status).toBe(404);
  });

  it("rejects invalid input, non-JSON bodies and cross-origin requests", async () => {
    const invalid = await trackPOST(
      makeRequest("/api/orders/track", { body: { orderNumber: "KD-000001", contact: "" } }),
    );
    expect(invalid.status).toBe(400);

    const empty = await trackPOST(makeRequest("/api/orders/track", { body: {} }));
    expect(empty.status).toBe(400);

    const nonJson = await trackPOST(
      makeRequest("/api/orders/track", {
        rawBody: "order=KD-000001",
        headers: { "content-type": "application/x-www-form-urlencoded" },
      }),
    );
    expect(nonJson.status).toBe(415);

    const badOrigin = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: "KD-000001", contact: BUYER_EMAIL },
        origin: "http://evil.example",
      }),
    );
    expect(badOrigin.status).toBe(403);

    const oversized = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: "KD-000001", contact: `${"a".repeat(6000)}@example.com` },
      }),
    );
    expect([400, 413]).toContain(oversized.status);
  });

  it("rate limits repeated tracking attempts per IP", async () => {
    const headers = { "x-forwarded-for": "203.0.113.222" };
    for (let index = 0; index < 20; index += 1) {
      const response = await trackPOST(
        makeRequest("/api/orders/track", {
          body: { orderNumber: "KD-000001", contact: "nobody@example.com" },
          headers,
        }),
      );
      expect(response.status).toBe(404);
    }

    const blocked = await trackPOST(
      makeRequest("/api/orders/track", {
        body: { orderNumber: "KD-000001", contact: "nobody@example.com" },
        headers,
      }),
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
  });
});
