import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitForTests } from "@/lib/rate-limit";

beforeEach(() => {
  resetRateLimitForTests();
});

describe("checkRateLimit", () => {
  it("allows requests up to the limit within the window and reports remaining quota", () => {
    const first = checkRateLimit("test:key", 3, 1000, 100);
    expect(first).toEqual({ allowed: true, remaining: 2, retryAfterSeconds: 0 });

    const second = checkRateLimit("test:key", 3, 1000, 200);
    expect(second).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });

    const third = checkRateLimit("test:key", 3, 1000, 300);
    expect(third).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
  });

  it("blocks over-limit requests and returns seconds until the window resets", () => {
    checkRateLimit("test:blocked", 1, 60_000, 1_000);
    const blocked = checkRateLimit("test:blocked", 1, 60_000, 1_500);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(60);
  });

  it("resets the bucket once the window expires", () => {
    checkRateLimit("test:window", 1, 1_000, 5_000);
    const blocked = checkRateLimit("test:window", 1, 1_000, 5_500);
    expect(blocked.allowed).toBe(false);

    const afterReset = checkRateLimit("test:window", 1, 1_000, 6_001);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(0);
  });

  it("keeps buckets isolated per key", () => {
    checkRateLimit("test:a", 1, 10_000, 0);
    const other = checkRateLimit("test:b", 1, 10_000, 0);
    expect(other.allowed).toBe(true);
  });
});
