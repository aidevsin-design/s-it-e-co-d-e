import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  chat: vi.fn(),
  catalog: null as unknown,
}));

vi.mock("@/lib/integrations/model-adapter", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/integrations/model-adapter")>();
  return { ...actual, chat: mocks.chat };
});

vi.mock("@/lib/models/server", () => ({
  getModelCatalog: vi.fn(async () => mocks.catalog),
}));

import { POST as aiChatPOST } from "@/app/api/ai/chat/route";
import { GET as aiModelsGET } from "@/app/api/ai/models/route";
import { chat } from "@/lib/integrations/model-adapter";
import {
  ProviderError,
  providerErrorFromException,
  providerErrorFromResponse,
} from "@/lib/integrations/provider-error";
import { planChatAttempts, routeChat, RouterError } from "@/lib/integrations/model-router";
import type { ModelCatalog } from "@/lib/models/server";
import { resetRateLimitForTests } from "@/lib/rate-limit";
import { aiChatRequestSchema } from "@/lib/validation/ai";

const ORIGIN = "http://localhost:3000";

const TEST_CATALOG: ModelCatalog = {
  models: [
    {
      id: "auto/chat:free",
      name: "FreeAI Auto Chat",
      type: "chat",
      endpoint: "/chat/completions",
      provider: "FreeAI",
      source: "freeai",
      free: true,
    },
    {
      id: "auto/reasoning:free",
      name: "FreeAI Auto Reasoning",
      type: "chat",
      endpoint: "/chat/completions",
      provider: "FreeAI",
      source: "freeai",
      free: true,
    },
    {
      id: "big-pickle",
      name: "Big Pickle",
      type: "chat",
      endpoint: "/openai/v1/chat/completions",
      provider: "OpenCode",
      source: "opencode",
      free: true,
    },
    {
      id: "gpt-6.3-astra",
      name: "GPT 6.3 Astra",
      type: "chat",
      endpoint: "/openai/v1/responses",
      provider: "OpenCode",
      source: "opencode",
      free: false,
    },
    {
      id: "gpt-image-2.5-sunburst",
      name: "GPT Image",
      type: "image",
      endpoint: "/openai/v1/images/generations",
      provider: "OpenCode",
      source: "opencode",
      free: false,
    },
  ],
  freeModels: [],
  defaultModel: "auto/chat:free",
  providers: {
    opencode: { configured: true, available: true, modelCount: 2, freeModelCount: 1 },
    freeai: { configured: true, available: true, modelCount: 2, freeModelCount: 2 },
  },
  fetchedAt: "2026-01-01T00:00:00.000Z",
};
TEST_CATALOG.freeModels = TEST_CATALOG.models.filter((model) => model.free);

function chatResponse(content: string, model = "auto/chat:free") {
  return {
    id: "cmpl-test",
    model,
    choices: [
      {
        index: 0,
        message: { role: "assistant" as const, content },
        finish_reason: "stop",
      },
    ],
    usage: { prompt_tokens: 5, completion_tokens: 7, total_tokens: 12 },
  };
}

function makeRequest(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    rawBody?: string;
    origin?: string | null;
    headers?: Record<string, string>;
  } = {},
): Request {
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

beforeEach(() => {
  mocks.chat.mockReset();
  mocks.catalog = TEST_CATALOG;
  resetRateLimitForTests();
});

afterEach(() => {
  delete process.env.FREEAI_API_KEY;
});

describe("provider error mapping", () => {
  it("maps rate limits, balance, auth, not-found and server errors to safe structured errors", () => {
    const rate = providerErrorFromResponse("freeai", 429, JSON.stringify({ error: { message: "FreeUsageLimitError", type: "FreeUsageLimitError" } }));
    expect(rate).toBeInstanceOf(ProviderError);
    expect(rate.status).toBe(429);
    expect(rate.code).toBe("FreeUsageLimitError");
    expect(rate.retryable).toBe(true);
    expect(rate.userMessage).toContain("سهمیه");

    const quotaInBody = providerErrorFromResponse("opencode", 400, JSON.stringify({ error: { message: "Quota exceeded for account" } }));
    expect(quotaInBody.status).toBe(429);

    const balance = providerErrorFromResponse("opencode", 402, JSON.stringify({ error: "no balance" }));
    expect(balance.status).toBe(402);
    expect(balance.retryable).toBe(false);

    const unauthorized = providerErrorFromResponse("opencode", 401, "invalid api key");
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.retryable).toBe(false);

    const missing = providerErrorFromResponse("freeai", 404, "not found");
    expect(missing.code).toBe("MODEL_NOT_FOUND");

    const badRequest = providerErrorFromResponse("freeai", 400, "bad model");
    expect(badRequest.status).toBe(400);
    expect(badRequest.retryable).toBe(false);

    const server = providerErrorFromResponse("freeai", 503, "upstream down");
    expect(server.status).toBe(502);
    expect(server.retryable).toBe(true);
  });

  it("maps timeouts and network failures and preserves existing ProviderError instances", () => {
    const timeout = providerErrorFromException("freeai", Object.assign(new Error("aborted"), { name: "TimeoutError" }));
    expect(timeout.status).toBe(504);
    expect(timeout.code).toBe("TIMEOUT");
    expect(timeout.retryable).toBe(true);

    const network = providerErrorFromException("opencode", new Error("fetch failed"));
    expect(network.status).toBe(503);
    expect(network.code).toBe("NETWORK_ERROR");

    const original = new ProviderError("freeai", { status: 429, message: "raw" });
    expect(providerErrorFromException("freeai", original)).toBe(original);
  });
});

describe("planChatAttempts", () => {
  it("tries the requested model first, then FreeAI free models before OpenCode free models", () => {
    const plans = planChatAttempts("gpt-6.3-astra", TEST_CATALOG);
    expect(plans).toEqual([
      { provider: "opencode", model: "gpt-6.3-astra", requested: true },
      { provider: "freeai", model: "auto/chat:free", requested: false },
      { provider: "freeai", model: "auto/reasoning:free", requested: false },
      { provider: "opencode", model: "big-pickle", requested: false },
    ]);
  });

  it("deduplicates the requested model when it is also a free fallback and caps attempts at four", () => {
    const plans = planChatAttempts("auto/chat:free", TEST_CATALOG);
    expect(plans[0]).toEqual({ provider: "freeai", model: "auto/chat:free", requested: true });
    expect(plans.filter((plan) => plan.model === "auto/chat:free")).toHaveLength(1);
    expect(plans.length).toBeLessThanOrEqual(4);
    expect(new Set(plans.map((plan) => `${plan.provider}:${plan.model}`)).size).toBe(plans.length);
  });

  it("routes auto/ and cheaperinference/ ids to FreeAI even when not listed in the catalog", () => {
    const plans = planChatAttempts("cheaperinference/glyph-cluster", TEST_CATALOG);
    expect(plans[0]).toEqual({ provider: "freeai", model: "cheaperinference/glyph-cluster", requested: true });
  });

  it("uses the default model when the request has no model and falls back to known free models on an empty catalog", () => {
    const defaulted = planChatAttempts("", TEST_CATALOG);
    expect(defaulted[0]).toEqual({ provider: "freeai", model: "auto/chat:free", requested: true });

    const empty = planChatAttempts("", { models: [], freeModels: [], defaultModel: "" });
    expect(empty.map((plan) => `${plan.provider}:${plan.model}`)).toEqual([
      "freeai:auto/chat:free",
      "opencode:big-pickle",
    ]);
  });
});

describe("routeChat fallback", () => {
  it("returns the first successful response without fallback", async () => {
    mocks.chat.mockResolvedValueOnce(chatResponse("سلام دنیا", "auto/chat:free"));

    const result = await routeChat("auto/chat:free", {
      model: "auto/chat:free",
      messages: [{ role: "user", content: "سلام" }],
    });

    expect(result.content).toBe("سلام دنیا");
    expect(result.resolvedProvider).toBe("freeai");
    expect(result.resolvedModel).toBe("auto/chat:free");
    expect(result.requestedModel).toBe("auto/chat:free");
    expect(result.usedFallback).toBe(false);
    expect(result.suggested).toEqual([]);
    expect(mocks.chat).toHaveBeenCalledTimes(1);
    expect(mocks.chat).toHaveBeenCalledWith(
      "freeai",
      expect.objectContaining({ model: "auto/chat:free", max_tokens: 1200 }),
    );
  });

  it("falls back to a free model when the requested paid model fails", async () => {
    mocks.chat
      .mockRejectedValueOnce(
        new ProviderError("opencode", { status: 402, code: "NO_BALANCE", message: "no balance" }),
      )
      .mockResolvedValueOnce(chatResponse("پاسخ رایگان", "auto/chat:free"));

    const result = await routeChat("gpt-6.3-astra", {
      model: "gpt-6.3-astra",
      messages: [{ role: "user", content: "سلام" }],
    });

    expect(result.content).toBe("پاسخ رایگان");
    expect(result.requestedModel).toBe("gpt-6.3-astra");
    expect(result.resolvedProvider).toBe("freeai");
    expect(result.resolvedModel).toBe("auto/chat:free");
    expect(result.usedFallback).toBe(true);
    expect(result.suggested.length).toBeGreaterThan(0);
    expect(result.suggested.some((model) => model.id === "auto/chat:free")).toBe(false);
    expect(mocks.chat).toHaveBeenCalledTimes(2);
  });

  it("treats an empty model response as a failed attempt and falls back", async () => {
    mocks.chat
      .mockResolvedValueOnce(chatResponse("   ", "auto/chat:free"))
      .mockResolvedValueOnce(chatResponse("متن معتبر", "auto/reasoning:free"));

    const result = await routeChat("auto/chat:free", {
      model: "auto/chat:free",
      messages: [{ role: "user", content: "سلام" }],
    });

    expect(result.content).toBe("متن معتبر");
    expect(result.resolvedProvider).toBe("freeai");
    expect(result.resolvedModel).toBe("auto/reasoning:free");
    expect(result.usedFallback).toBe(true);
    expect(mocks.chat).toHaveBeenCalledTimes(2);
  });

  it("throws AI_QUOTA_EXCEEDED when every attempt is rate limited", async () => {
    mocks.chat.mockRejectedValue(
      new ProviderError("freeai", { status: 429, code: "FreeUsageLimitError", message: "limit" }),
    );

    await expect(
      routeChat("auto/chat:free", { model: "auto/chat:free", messages: [{ role: "user", content: "سلام" }] }),
    ).rejects.toMatchObject({ name: "RouterError", status: 429, code: "AI_QUOTA_EXCEEDED" });
    expect(mocks.chat).toHaveBeenCalledTimes(3);
  });

  it("throws AI_TIMEOUT when at least one attempt timed out and others failed", async () => {
    mocks.chat.mockImplementation(async () => {
      const call = mocks.chat.mock.calls.length;
      if (call === 1) throw new ProviderError("freeai", { status: 504, code: "TIMEOUT", message: "timeout" });
      throw new ProviderError("freeai", { status: 402, code: "NO_BALANCE", message: "no balance" });
    });

    await expect(
      routeChat("auto/chat:free", { model: "auto/chat:free", messages: [{ role: "user", content: "سلام" }] }),
    ).rejects.toMatchObject({ name: "RouterError", status: 504, code: "AI_TIMEOUT" });
  });

  it("throws AI_UNAVAILABLE for mixed non-timeout failures and never exposes raw provider messages", async () => {
    mocks.chat.mockRejectedValue(new Error("SECRET_API_KEY=oc_super_secret_123 failed"));

    let caught: unknown = null;
    try {
      await routeChat("auto/chat:free", { model: "auto/chat:free", messages: [{ role: "user", content: "سلام" }] });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RouterError);
    const routerError = caught as RouterError;
    expect(routerError.status).toBe(503);
    expect(routerError.code).toBe("AI_UNAVAILABLE");
    expect(routerError.message).not.toContain("SECRET_API_KEY");
    expect(routerError.details.every((detail) => !detail.includes("SECRET_API_KEY"))).toBe(true);
  });
});

describe("AI request validation", () => {
  it("accepts valid payloads with defaults and rejects empty messages or oversized content", () => {
    const parsed = aiChatRequestSchema.safeParse({ messages: [{ role: "user", content: "سلام" }] });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.model).toBe("");
      expect(parsed.data.messages).toHaveLength(1);
    }

    expect(aiChatRequestSchema.safeParse({ messages: [] }).success).toBe(false);
    expect(
      aiChatRequestSchema.safeParse({ messages: [{ role: "user", content: "   " }] }).success,
    ).toBe(false);
    expect(
      aiChatRequestSchema.safeParse({ messages: [{ role: "user", content: "a".repeat(8001) }] }).success,
    ).toBe(false);
    expect(
      aiChatRequestSchema.safeParse({ messages: [{ role: "system", content: "ok" }], maxTokens: 10 }).success,
    ).toBe(false);
  });
});

describe("AI routes", () => {
  it("POST /api/ai/chat validates input, enforces same-origin and returns the model response", async () => {
    const blockedOrigin = await aiChatPOST(
      makeRequest("/api/ai/chat", {
        body: { messages: [{ role: "user", content: "سلام" }] },
        origin: "http://evil.example",
      }),
    );
    expect(blockedOrigin.status).toBe(403);

    const invalid = await aiChatPOST(makeRequest("/api/ai/chat", { body: { messages: [] } }));
    expect(invalid.status).toBe(400);

    const nonJson = await aiChatPOST(
      makeRequest("/api/ai/chat", {
        rawBody: "hello",
        headers: { "content-type": "text/plain", "x-forwarded-for": "198.51.100.10" },
      }),
    );
    expect(nonJson.status).toBe(415);

    mocks.chat.mockResolvedValueOnce({
      ...chatResponse("پاسخ آزمایشی", "auto/chat:free"),
      usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
    });

    const ok = await aiChatPOST(
      makeRequest("/api/ai/chat", {
        body: { model: "auto/chat:free", messages: [{ role: "user", content: "سلام" }] },
        headers: { "x-forwarded-for": "198.51.100.11" },
      }),
    );
    expect(ok.status).toBe(200);
    const body = await ok.json();
    expect(body.ok).toBe(true);
    expect(body.content).toBe("پاسخ آزمایشی");
    expect(body.model).toBe("auto/chat:free");
    expect(body.provider).toBe("freeai");
    expect(body.requestedModel).toBe("auto/chat:free");
    expect(body.usedFallback).toBe(false);
    expect(body.suggested).toEqual([]);
    expect(body.usage.total_tokens).toBe(30);
    expect(ok.headers.get("cache-control")).toContain("no-store");
  });

  it("POST /api/ai/chat maps router errors to clean status codes", async () => {
    mocks.chat.mockRejectedValue(
      new ProviderError("freeai", { status: 429, code: "FreeUsageLimitError", message: "limit" }),
    );

    const response = await aiChatPOST(
      makeRequest("/api/ai/chat", {
        body: { messages: [{ role: "user", content: "سلام" }] },
        headers: { "x-forwarded-for": "198.51.100.12" },
      }),
    );
    expect(response.status).toBe(429);
    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.code).toBe("AI_QUOTA_EXCEEDED");
    expect(body.error).toContain("سهمیه");
  });

  it("POST /api/ai/chat rate limits per IP after 20 requests", async () => {
    for (let index = 0; index < 20; index += 1) {
      const response = await aiChatPOST(
        makeRequest("/api/ai/chat", {
          body: { messages: [] },
          headers: { "x-forwarded-for": "198.51.100.50" },
        }),
      );
      expect(response.status).toBe(400);
    }

    const blocked = await aiChatPOST(
      makeRequest("/api/ai/chat", {
        body: { messages: [{ role: "user", content: "سلام" }] },
        headers: { "x-forwarded-for": "198.51.100.50" },
      }),
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(vi.mocked(chat)).not.toHaveBeenCalled();
  });

  it("GET /api/ai/models returns the catalog without leaking server secrets", async () => {
    process.env.FREEAI_API_KEY = "freeai-secret-value-should-not-leak";

    const response = await aiModelsGET();
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).not.toContain("freeai-secret-value-should-not-leak");
    const body = JSON.parse(text);
    expect(body.ok).toBe(true);
    expect(body.defaultModel).toBe("auto/chat:free");
    expect(body.models.length).toBe(TEST_CATALOG.models.length);
    expect(body.freeModels.every((model: { free?: boolean }) => model.free === true)).toBe(true);
    expect(body.providers.freeai.configured).toBe(true);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
});
