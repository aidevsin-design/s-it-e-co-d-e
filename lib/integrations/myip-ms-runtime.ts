/**
 * Server-side rate limits and short-lived cache for the myip.ms Whois route.
 *
 * These maps are per Node.js process. A multi-instance deployment should move
 * them to Redis/Upstash; the current limits still protect a single instance and
 * fail closed when the provider quota is reached.
 */

import type { MyipMsWhoisResult } from "./myip-ms";

const RATE_WINDOW_MS = 10_000;
const RATE_LIMIT_MAX = 15;
const CACHE_TTL_MS = 60_000;
const CACHE_MAX_ENTRIES = 200;
const MAX_BURST_KEYS = 5_000;

type BurstBucket = { start: number; count: number };
type CounterBucket = { period: string; count: number };

const bursts = new Map<string, BurstBucket>();
let dailyBucket: CounterBucket = { period: "", count: 0 };
let monthlyBucket: CounterBucket = { period: "", count: 0 };
const cache = new Map<string, { expiresAt: number; value: MyipMsWhoisResult }>();

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export type MyipMsLimits = {
  burstMax: number;
  burstWindowMs: number;
  dailyLimit: number;
  monthlyLimit: number;
  cacheTtlMs: number;
};

export function getMyipMsLimits(): MyipMsLimits {
  return {
    burstMax: RATE_LIMIT_MAX,
    burstWindowMs: RATE_WINDOW_MS,
    dailyLimit: envInt("MYIP_MS_DAILY_LIMIT", 1_200),
    monthlyLimit: envInt("MYIP_MS_MONTHLY_LIMIT", 30_000),
    cacheTtlMs: CACHE_TTL_MS,
  };
}

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number; reason: "burst" | "daily" | "monthly" };

function pruneBurstKeys(now: number): void {
  if (bursts.size <= MAX_BURST_KEYS) return;
  for (const [key, bucket] of bursts) {
    if (now - bucket.start >= RATE_WINDOW_MS) bursts.delete(key);
  }
}

export function checkMyipMsRateLimit(clientKey: string): RateLimitResult {
  const limits = getMyipMsLimits();
  const now = Date.now();

  const burst = bursts.get(clientKey);
  if (!burst || now - burst.start >= RATE_WINDOW_MS) {
    bursts.set(clientKey, { start: now, count: 1 });
    pruneBurstKeys(now);
    return { allowed: true };
  }

  if (burst.count >= limits.burstMax) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((burst.start + RATE_WINDOW_MS - now) / 1000)),
      reason: "burst",
    };
  }
  burst.count += 1;

  const day = new Date(now).toISOString().slice(0, 10);
  const month = day.slice(0, 7);

  if (dailyBucket.period !== day) {
    dailyBucket = { period: day, count: 0 };
  }
  if (dailyBucket.count >= limits.dailyLimit) {
    return { allowed: false, retryAfterSeconds: 3_600, reason: "daily" };
  }
  dailyBucket.count += 1;

  if (monthlyBucket.period !== month) {
    monthlyBucket = { period: month, count: 0 };
  }
  if (monthlyBucket.count >= limits.monthlyLimit) {
    return { allowed: false, retryAfterSeconds: 86_400, reason: "monthly" };
  }
  monthlyBucket.count += 1;

  return { allowed: true };
}

export function getCachedWhois(target: string): MyipMsWhoisResult | null {
  const entry = cache.get(target);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(target);
    return null;
  }
  return {
    ...entry.value,
    cached: true,
    cachedAt: entry.value.fetchedAt,
  };
}

export function setCachedWhois(target: string, value: MyipMsWhoisResult): void {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(target, { expiresAt: Date.now() + getMyipMsLimits().cacheTtlMs, value });
}

export function resetMyipMsRuntime(): void {
  bursts.clear();
  dailyBucket = { period: "", count: 0 };
  monthlyBucket = { period: "", count: 0 };
  cache.clear();
}