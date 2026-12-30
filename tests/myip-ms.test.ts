import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildMyipMsWhoisUrl,
  buildMyipMsTimestamp,
  getMyipMsCredentials,
  parseWhoisTarget,
} from "@/lib/integrations/myip-ms";
import {
  getCachedWhois,
  resetMyipMsRuntime,
  setCachedWhois,
} from "@/lib/integrations/myip-ms-runtime";
import { GET as whoisGET } from "@/app/api/integrations/myip-ms/whois/route";

const ROUTE_URL = "http://localhost/api/integrations/myip-ms/whois";

function whoisRequest(target: string): Request {
  return new Request(`${ROUTE_URL}?target=${encodeURIComponent(target)}`, {
    method: "GET",
  });
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("myip.ms URL and signature helpers", () => {
  it("formats the provider timestamp in UTC with the documented Ym-d_H:i:s layout", () => {
    expect(buildMyipMsTimestamp(new Date("2026-12-29T12:34:56Z"))).toBe(
      "202612-29_12:34:56",
    );
  });

  it("builds the documented whois URL, signature and asarray suffix", () => {
    const built = buildMyipMsWhoisUrl({
      apiId: "id-123",
      apiKey: "key-456",
      target: "Example.COM",
      date: new Date("2026-12-29T12:34:56Z"),
    });
    const timestamp = "202612-29_12:34:56";
    const expected = createHash("md5")
      .update(
        "https://api.myip.ms/whois/example.com/api_id/id-123/api_key/key-456/timestamp/" +
          timestamp,
      )
      .digest("hex");

    expect(built.query).toBe("whois/example.com");
    expect(built.timestamp).toBe(timestamp);
    expect(built.signature).toBe(expected);
    expect(built.url).toBe(
      `https://api.myip.ms/whois/example.com/api_id/id-123/api_key/key-456` +
        `/signature/${expected}/timestamp/${timestamp}/asarray/yes`,
    );
  });

  it("omits the asarray suffix when requested", () => {
    const built = buildMyipMsWhoisUrl({
      apiId: "id",
      apiKey: "key",
      target: "8.8.8.8",
      asArray: false,
      date: new Date("2026-12-29T12:34:56Z"),
    });
    expect(built.url.endsWith("/timestamp/202612-29_12:34:56")).toBe(true);
    expect(built.url).not.toContain("/asarray/yes");
  });

  it("validates domains and IPs and rejects path or whitespace injection", () => {
    expect(parseWhoisTarget("Example.COM")).toEqual({ ok: true, value: "example.com" });
    expect(parseWhoisTarget("8.8.8.8")).toEqual({ ok: true, value: "8.8.8.8" });
    expect(parseWhoisTarget("2606:4700:4700::1111")).toEqual({
      ok: true,
      value: "2606:4700:4700::1111",
    });

    for (const invalid of ["", "   ", "example.com/path", "example.com?x=1", "not a target", "-bad.com"]) {
      expect(parseWhoisTarget(invalid).ok).toBe(false);
    }
  });

  it("requires usable HTTPS credentials and never accepts unsafe values", () => {
    expect(
      getMyipMsCredentials({
        MYIP_MS_API_ID: "id",
        MYIP_MS_API_KEY: "key",
        MYIP_MS_API_BASE: "https://api.myip.ms/",
      }),
    ).toEqual({
      apiId: "id",
      apiKey: "key",
      apiUrl: "https://api.myip.ms",
    });
    expect(getMyipMsCredentials({ MYIP_MS_API_ID: "id" })).toBeNull();
    expect(
      getMyipMsCredentials({ MYIP_MS_API_ID: "id", MYIP_MS_API_KEY: "a/b" }),
    ).toBeNull();
    expect(
      getMyipMsCredentials({
        MYIP_MS_API_ID: "id",
        MYIP_MS_API_KEY: "key",
        MYIP_MS_API_BASE: "http://api.myip.ms",
      }),
    ).toBeNull();
  });
});

describe("myip.ms Whois route", () => {
  beforeEach(() => {
    resetMyipMsRuntime();
    vi.stubEnv("MYIP_MS_API_ID", "test-id");
    vi.stubEnv("MYIP_MS_API_KEY", "test-key");
    vi.stubEnv("MYIP_MS_API_BASE", "https://api.myip.ms");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns 503 without calling the provider when credentials are missing", async () => {
    vi.stubEnv("MYIP_MS_API_ID", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await whoisGET(whoisRequest("example.com"));
    expect(response.status).toBe(503);
    expect((await response.json()).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid targets before touching the provider", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await whoisGET(whoisRequest("example.com/path"));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxies a successful whois response without exposing credentials", async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => jsonResponse([{ country: "Testland" }]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await whoisGET(whoisRequest("example.com"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.target).toBe("example.com");
    expect(body.source).toBe("myip.ms");
    expect(body.cached).toBe(false);
    expect(body.data).toEqual([{ country: "Testland" }]);
    expect(JSON.stringify(body)).not.toContain("test-key");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(calledUrl).toContain("/whois/example.com/api_id/test-id/api_key/test-key/");
    expect(calledUrl).toContain("/asarray/yes");
  });

  it("serves repeated lookups from cache with one provider call", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ country: "Cacheland" }));
    vi.stubGlobal("fetch", fetchMock);

    const first = await whoisGET(whoisRequest("cache-test.example"));
    expect(first.status).toBe(200);
    const second = await whoisGET(whoisRequest("cache-test.example"));
    expect(second.status).toBe(200);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const firstBody = await first.json();
    const secondBody = await second.json();
    expect(firstBody.cached).toBe(false);
    expect(secondBody.cached).toBe(true);
    expect(secondBody.fetchedAt).toBe(firstBody.fetchedAt);
    expect(getCachedWhois("cache-test.example")).not.toBeNull();
  });

  it("returns 502 when the provider reports an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ status: "error", error_desc: "invalid api_id or api_key" }, 200),
      ),
    );

    const response = await whoisGET(whoisRequest("error.example"));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("invalid api_id");
  });

  it("returns 502 when the provider responds with HTTP 500", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ status: "error", error_desc: "upstream" }, 500)));

    const response = await whoisGET(whoisRequest("upstream.example"));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("upstream");
  });

  it("returns 504 when the provider hangs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw Object.assign(new Error("aborted"), { name: "AbortError" });
      }),
    );

    const response = await whoisGET(whoisRequest("slow.example"));
    expect(response.status).toBe(504);
  });

  it("returns 502 when the provider body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("not json", { status: 200 })),
    );

    const response = await whoisGET(whoisRequest("text.example"));
    expect(response.status).toBe(502);
  });

  it("enforces 15 requests per 10 seconds per client", async () => {
    const fetchMock = vi.fn(async () => jsonResponse([{ ok: true }]));
    vi.stubGlobal("fetch", fetchMock);

    for (let index = 0; index < 15; index += 1) {
      const response = await whoisGET(whoisRequest(`burst-${index}.example`));
      expect(response.status).toBe(200);
    }

    const blocked = await whoisGET(whoisRequest("burst-15.example"));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(15);
  });
});