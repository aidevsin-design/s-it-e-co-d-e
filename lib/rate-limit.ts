/**
 * محدودکنندهٔ نرخ درون‌حافظه‌ای (fixed window) برای مسیرهای حساس عمومی.
 * برای استقرار چندنمونه‌ای، محدودیت نهایی باید در لبه/ذخیره‌ساز مشترک انجام شود؛
 * این لایه برای محافظت پایه در تک‌نمونه/توسعه است.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function checkRateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      // حذف قدیمی‌ترین ورودی‌ها برای جلوگیری از رشد نامحدود حافظه.
      const cutoff = now - windowMs;
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= cutoff || buckets.size > MAX_BUCKETS) buckets.delete(bucketKey);
        if (buckets.size <= MAX_BUCKETS / 2) break;
      }
    }
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitForTests(): void {
  buckets.clear();
}
