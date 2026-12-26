import { NextResponse } from "next/server";
import { isUniqueViolation } from "@/lib/db";

export const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, max-age=0",
};

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function jsonResponse<T>(data: T, init?: ResponseInit & { headers?: Record<string, string> }): NextResponse {
  return NextResponse.json(data, {
    ...init,
    headers: { ...NO_STORE_HEADERS, ...(init?.headers ?? {}) },
  });
}

export function apiError(status: number, error: string, extra?: Record<string, unknown>): NextResponse {
  return jsonResponse({ ok: false, error, ...(extra ?? {}) }, { status });
}

export function handleRouteError(error: unknown, context: string): NextResponse {
  if (error instanceof HttpError) {
    return apiError(error.status, error.message);
  }
  if (isUniqueViolation(error)) {
    return apiError(409, "رکوردی با این شناسه یا مقدار یکتا از قبل وجود دارد.");
  }
  console.error(`[api] ${context} failed`, error);
  return apiError(500, "خطای داخلی سرور. لطفاً دوباره تلاش کنید.");
}

/** بررسی Origin برای درخواست‌های تغییردهنده (لایه دوم CSRF در کنار SameSite=Lax). */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new HttpError(403, "مبدأ درخواست معتبر نیست.");
  }
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim();
  if (!host || originHost !== host) {
    throw new HttpError(403, "درخواست از مبدأ نامعتبر رد شد.");
  }
}

export function assertJsonContentType(request: Request): void {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "نوع محتوای درخواست باید application/json باشد.");
  }
}

export function assertMultipartContentType(request: Request): void {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    throw new HttpError(415, "نوع محتوای درخواست باید multipart/form-data باشد.");
  }
}

export type ReadJsonOptions = {
  maxBytes: number;
  errorMessage?: string;
};

async function readRequestBytes(request: Request, options: ReadJsonOptions): Promise<Uint8Array> {
  const { maxBytes, errorMessage = "حجم درخواست بیش از حد مجاز است." } = options;

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new HttpError(413, errorMessage);
    }
  }

  if (!request.body) {
    throw new HttpError(400, "بدنه درخواست خالی است.");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new HttpError(413, errorMessage);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  if (total === 0) {
    throw new HttpError(400, "بدنه درخواست خالی است.");
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

/**
 * خواندن بدنه JSON با سقف واقعی بایت‌ها (نه فقط اعتماد به هدر Content-Length).
 * بدنه بیش از حد مجاز، JSON نامعتبر و نوع محتوای غیر JSON همگی رد می‌شوند.
 */
export async function readJsonBody(request: Request, options: ReadJsonOptions): Promise<unknown> {
  assertJsonContentType(request);
  const merged = await readRequestBytes(request, options);

  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(merged));
  } catch {
    throw new HttpError(400, "ساختار JSON ارسالی معتبر نیست.");
  }
  return raw;
}

/**
 * خواندن بدنه متنی خام با سقف واقعی بایت‌ها؛ برای webhookها که باید امضا را
 * روی بدنه خام و بدون تغییر بررسی کنند (Content-Type اجباری نیست).
 */
export async function readRawBody(request: Request, options: ReadJsonOptions): Promise<string> {
  const merged = await readRequestBytes(request, options);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(merged);
  } catch {
    throw new HttpError(400, "بدنه درخواست UTF-8 معتبر نیست.");
  }
}

/**
 * خواندن FormData (multipart/form-data) با سقف واقعی بایت‌ها.
 * ابتدا بدنه خام با همان محدودیت streaming خوانده می‌شود تا بدنه بزرگ حافظه را اشغال نکند،
 * سپس با همان Content-Type (شامل boundary) پارس می‌شود.
 */
export async function readMultipartFormData(request: Request, options: ReadJsonOptions): Promise<FormData> {
  assertMultipartContentType(request);
  const contentType = request.headers.get("content-type") ?? "";
  const merged = await readRequestBytes(request, options);
  try {
    return await new Response(new Uint8Array(merged), { headers: { "content-type": contentType } }).formData();
  } catch {
    throw new HttpError(400, "ساختار فرم ارسالی معتبر نیست.");
  }
}

export function getClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 80) || null;
  const realIp = request.headers.get("x-real-ip");
  return realIp?.trim().slice(0, 80) || null;
}
