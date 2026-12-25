import { createHmac, timingSafeEqual } from "node:crypto";

/** پیش‌فرض اعتبار لینک دانلود موقت: یک ساعت. */
export const DEFAULT_DOWNLOAD_TTL_SECONDS = 3600;
const MIN_TTL_SECONDS = 60;
const MAX_TTL_SECONDS = 24 * 3600;

function getDownloadSecret(): string {
  const secret = process.env.DOWNLOAD_SIGNING_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("DOWNLOAD_SIGNING_SECRET must be set in production to sign download links.");
  }
  return "dev-only-download-signing-secret";
}

/** امضای لینک دانلود روی شناسه تحویل و زمان انقضا (HMAC-SHA256). */
export function signDownloadToken(deliverableId: string, expiresAt: number): string {
  return createHmac("sha256", getDownloadSecret()).update(`${deliverableId}:${expiresAt}`).digest("hex");
}

/** بررسی امضا با مقایسه ثابت‌زمان؛ تغییر شناسه یا انقضا امضا را باطل می‌کند. */
export function verifyDownloadToken(deliverableId: string, expiresAt: number, token: string): boolean {
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= 0) return false;
  const expected = signDownloadToken(deliverableId, expiresAt);
  const provided = token.trim();
  if (expected.length !== provided.length) return false;
  try {
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"));
  } catch {
    return false;
  }
}

export function isDownloadExpired(expiresAt: number, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  return !Number.isSafeInteger(expiresAt) || expiresAt <= nowSeconds;
}

/** ساخت لینک دانلود موقت امضاشده (مسیر نسبی؛ در route به Response تبدیل می‌شود). */
export function buildDownloadUrl(
  deliverableId: string,
  ttlSeconds = DEFAULT_DOWNLOAD_TTL_SECONDS,
): { url: string; expiresAt: number } {
  const ttl = Math.max(MIN_TTL_SECONDS, Math.min(MAX_TTL_SECONDS, Math.round(ttlSeconds)));
  const expiresAt = Math.floor(Date.now() / 1000) + ttl;
  const token = signDownloadToken(deliverableId, expiresAt);
  const url = `/api/deliverables/${encodeURIComponent(deliverableId)}/download?expires=${expiresAt}&token=${encodeURIComponent(token)}`;
  return { url, expiresAt };
}
