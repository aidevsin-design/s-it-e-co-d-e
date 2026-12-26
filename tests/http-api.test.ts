import { describe, expect, it } from "vitest";
import {
  HttpError,
  assertJsonContentType,
  assertMultipartContentType,
  assertSameOrigin,
  handleRouteError,
  readJsonBody,
  readMultipartFormData,
  readRawBody,
} from "@/lib/http/api";

function expectHttpError(fn: () => unknown, status: number): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(status);
    return;
  }
  throw new Error(`Expected HttpError ${status} but nothing was thrown`);
}

async function expectAsyncHttpError(promise: Promise<unknown>, status: number): Promise<void> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(status);
    return;
  }
  throw new Error(`Expected HttpError ${status} but nothing was thrown`);
}

function makeRequest(url: string, headers: Record<string, string>, body?: string): Request {
  return new Request(url, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body,
  });
}

describe("readJsonBody", () => {
  it("JSON معتبر را می‌خواند", async () => {
    const request = makeRequest(
      "http://localhost:3000/api/auth/login",
      { "content-type": "application/json; charset=utf-8" },
      JSON.stringify({ identifier: "negar@kodra.ir", password: "secret" }),
    );
    const parsed = await readJsonBody(request, { maxBytes: 1_000 });
    expect(parsed).toEqual({ identifier: "negar@kodra.ir", password: "secret" });
  });

  it("Content-Type غیر JSON را با 415 رد می‌کند", async () => {
    const request = makeRequest("http://localhost:3000/api/x", { "content-type": "text/plain" }, '{"a":1}');
    await expectAsyncHttpError(readJsonBody(request, { maxBytes: 1_000 }), 415);
  });

  it("JSON نامعتبر را با 400 رد می‌کند", async () => {
    const request = makeRequest("http://localhost:3000/api/x", { "content-type": "application/json" }, "{invalid");
    await expectAsyncHttpError(readJsonBody(request, { maxBytes: 1_000 }), 400);
  });

  it("بدنه خالی را با 400 رد می‌کند", async () => {
    const noBody = makeRequest("http://localhost:3000/api/x", { "content-type": "application/json" });
    await expectAsyncHttpError(readJsonBody(noBody, { maxBytes: 1_000 }), 400);

    const zeroBytes = makeRequest("http://localhost:3000/api/x", { "content-type": "application/json" }, "");
    await expectAsyncHttpError(readJsonBody(zeroBytes, { maxBytes: 1_000 }), 400);
  });

  it("حجم واقعی بدنه بیش از سقف را با 413 رد می‌کند", async () => {
    const body = JSON.stringify({ data: "x".repeat(300) });
    const request = makeRequest("http://localhost:3000/api/x", { "content-type": "application/json" }, body);
    await expectAsyncHttpError(readJsonBody(request, { maxBytes: 100 }), 413);
  });

  it("هدر Content-Length بزرگتر از سقف را بدون خواندن بدنه رد می‌کند", async () => {
    const request = makeRequest(
      "http://localhost:3000/api/x",
      { "content-type": "application/json", "content-length": "999999" },
      '{"a":1}',
    );
    await expectAsyncHttpError(readJsonBody(request, { maxBytes: 1_000 }), 413);
  });

  it("UTF-8 نامعتبر را با 400 رد می‌کند", async () => {
    const invalidUtf8 = new Uint8Array([0x7b, 0x22, 0xff, 0xfe, 0x22, 0x3a, 0x31, 0x7d]);
    const request = new Request("http://localhost:3000/api/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: invalidUtf8,
    });
    await expectAsyncHttpError(readJsonBody(request, { maxBytes: 1_000 }), 400);
  });
});

describe("readRawBody", () => {
  it("بدنه خام را بدون نیاز به Content-Type JSON و بدون تغییر برمی‌گرداند", async () => {
    const raw = '{"event":"paid","signature":"abc"}\n';
    const request = makeRequest("http://localhost:3000/api/payments/webhook/test", { "content-type": "text/plain" }, raw);
    await expect(readRawBody(request, { maxBytes: 1_000 })).resolves.toBe(raw);
  });

  it("بدنه خالی، UTF-8 نامعتبر و حجم بیش از سقف را رد می‌کند", async () => {
    const empty = makeRequest("http://localhost:3000/api/payments/webhook/test", {});
    await expectAsyncHttpError(readRawBody(empty, { maxBytes: 1_000 }), 400);

    const invalidUtf8 = new Request("http://localhost:3000/api/payments/webhook/test", {
      method: "POST",
      headers: { "content-type": "application/octet-stream" },
      body: new Uint8Array([0xff, 0xfe, 0x00]),
    });
    await expectAsyncHttpError(readRawBody(invalidUtf8, { maxBytes: 1_000 }), 400);

    const tooLarge = makeRequest("http://localhost:3000/api/x", {}, "x".repeat(200));
    await expectAsyncHttpError(readRawBody(tooLarge, { maxBytes: 100, errorMessage: "بزرگ است" }), 413);
  });
});

describe("assertSameOrigin / assertJsonContentType", () => {
  it("مبدأ همسان را می‌پذیرد", () => {
    const request = makeRequest(
      "http://localhost:3000/api/header-config",
      { origin: "https://kodra.ir", "x-forwarded-host": "kodra.ir" },
      "{}",
    );
    expect(() => assertSameOrigin(request)).not.toThrow();
  });

  it("مبدأ ناهمسان را با 403 رد می‌کند", () => {
    const request = makeRequest(
      "http://localhost:3000/api/header-config",
      { origin: "https://evil.example", "x-forwarded-host": "kodra.ir" },
      "{}",
    );
    expectHttpError(() => assertSameOrigin(request), 403);
  });

  it("Origin نامعتبر یا بدون Host را با 403 رد می‌کند", () => {
    const malformed = makeRequest(
      "http://localhost:3000/api/x",
      { origin: "not a url", "x-forwarded-host": "kodra.ir" },
      "{}",
    );
    expectHttpError(() => assertSameOrigin(malformed), 403);

    const noHost = makeRequest("http://localhost:3000/api/x", { origin: "https://kodra.ir" }, "{}");
    expectHttpError(() => assertSameOrigin(noHost), 403);
  });

  it("درخواست بدون Origin را می‌پذیرد و چند Host پشت پراکسی را جدا می‌کند", () => {
    const noOrigin = makeRequest("http://localhost:3000/api/x", {}, "{}");
    expect(() => assertSameOrigin(noOrigin)).not.toThrow();

    const proxied = makeRequest(
      "http://localhost:3000/api/x",
      { origin: "https://kodra.ir", "x-forwarded-host": "kodra.ir, internal-proxy:3000" },
      "{}",
    );
    expect(() => assertSameOrigin(proxied)).not.toThrow();
  });

  it("assertJsonContentType فقط application/json را می‌پذیرد", () => {
    const ok = makeRequest("http://x/api", { "content-type": "application/json; charset=utf-8" });
    expect(() => assertJsonContentType(ok)).not.toThrow();
    const bad = makeRequest("http://x/api", { "content-type": "application/x-www-form-urlencoded" });
    expectHttpError(() => assertJsonContentType(bad), 415);
  });
});

describe("readMultipartFormData / assertMultipartContentType", () => {
  it("فرم multipart معتبر را با فایل و فیلد متنی برمی‌گرداند", async () => {
    const form = new FormData();
    form.append("note", "سلام کدرا");
    form.append("file", new Blob(["HELLO-UPLOAD"], { type: "application/octet-stream" }), "guide.pdf");
    const request = new Request("http://localhost:3000/api/admin/deliverables/dl-1/upload", {
      method: "POST",
      body: form,
    });

    expect(request.headers.get("content-type")).toContain("multipart/form-data; boundary=");
    const parsed = await readMultipartFormData(request, { maxBytes: 10_000 });
    expect(parsed.get("note")).toBe("سلام کدرا");
    const file = parsed.get("file");
    expect(typeof file).not.toBe("string");
    expect((file as File).name).toBe("guide.pdf");
    expect((file as File).size).toBe("HELLO-UPLOAD".length);
    expect(await (file as File).text()).toBe("HELLO-UPLOAD");
  });

  it("Content-Type غیر multipart را با 415 رد می‌کند", async () => {
    const request = makeRequest("http://localhost:3000/api/x", { "content-type": "application/json" }, "{}");
    await expectAsyncHttpError(readMultipartFormData(request, { maxBytes: 1_000 }), 415);

    const missing = makeRequest("http://localhost:3000/api/x", {}, "x");
    await expectAsyncHttpError(readMultipartFormData(missing, { maxBytes: 1_000 }), 415);
  });

  it("بدنه خالی یا ساختار multipart نامعتبر را با 400 رد می‌کند", async () => {
    const empty = makeRequest("http://localhost:3000/api/x", {
      "content-type": "multipart/form-data; boundary=kodra",
    });
    await expectAsyncHttpError(readMultipartFormData(empty, { maxBytes: 1_000 }), 400);

    const malformed = makeRequest(
      "http://localhost:3000/api/x",
      { "content-type": "multipart/form-data; boundary=kodra" },
      "this-is-not-a-multipart-body",
    );
    await expectAsyncHttpError(readMultipartFormData(malformed, { maxBytes: 1_000 }), 400);
  });

  it("حجم واقعی و Content-Length بیش از سقف را با 413 رد می‌کند", async () => {
    const form = new FormData();
    form.append("file", new Blob(["x".repeat(500)]), "big.txt");
    const big = new Request("http://localhost:3000/api/x", { method: "POST", body: form });
    await expectAsyncHttpError(readMultipartFormData(big, { maxBytes: 100 }), 413);

    const declared = makeRequest(
      "http://localhost:3000/api/x",
      { "content-type": "multipart/form-data; boundary=kodra", "content-length": "999999" },
      "--kodra--",
    );
    await expectAsyncHttpError(readMultipartFormData(declared, { maxBytes: 1_000 }), 413);
  });

  it("assertMultipartContentType فقط multipart/form-data را می‌پذیرد", () => {
    const ok = makeRequest("http://localhost:3000/api/x", {
      "content-type": "multipart/form-data; boundary=----kodra",
    });
    expect(() => assertMultipartContentType(ok)).not.toThrow();

    const json = makeRequest("http://localhost:3000/api/x", { "content-type": "application/json" });
    expectHttpError(() => assertMultipartContentType(json), 415);
  });
});

describe("handleRouteError", () => {
  it("HttpError را به پاسخ JSON با وضعیت مناسب تبدیل می‌کند", async () => {
    const response = handleRouteError(new HttpError(403, "دسترسی ممنوع"), "test");
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toContain("no-store");
    await expect(response.json()).resolves.toEqual({ ok: false, error: "دسترسی ممنوع" });
  });
});
