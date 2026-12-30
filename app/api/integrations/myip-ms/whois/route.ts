import {
  buildMyipMsWhoisUrl,
  getMyipMsCredentials,
  parseWhoisTarget,
  type MyipMsWhoisResult,
} from "@/lib/integrations/myip-ms";
import {
  checkMyipMsRateLimit,
  getCachedWhois,
  setCachedWhois,
} from "@/lib/integrations/myip-ms-runtime";
import { apiError, handleRouteError, jsonResponse } from "@/lib/http/api";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PROVIDER_TIMEOUT_MS = 10_000;
const MAX_ERROR_LENGTH = 300;

function truncate(value: string, max = MAX_ERROR_LENGTH): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function extractProviderError(payload: unknown): string | null {
  if (Array.isArray(payload)) {
    for (const item of payload) {
      const error = extractProviderError(item);
      if (error) return error;
    }
    return null;
  }

  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as Record<string, unknown>;
  const isError = record.status === "error" || record.error === true;
  if (!isError) return null;

  const description = record.error_desc ?? record.error_description ?? record.message;
  if (typeof description === "string" && description.trim()) {
    return truncate(description);
  }
  return "myip.ms گزارش خطا داد.";
}

function clientKey(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local"
  ).slice(0, 64);
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const targetResult = parseWhoisTarget(url.searchParams.get("target") ?? "");
    if (!targetResult.ok) return apiError(400, targetResult.message);
    const target = targetResult.value;

    const credentials = getMyipMsCredentials();
    if (!credentials) {
      return apiError(
        503,
        "سرویس Whois هنوز پیکربندی نشده است؛ کلید myip.ms باید سمت سرور تنظیم شود.",
      );
    }

    const rate = checkMyipMsRateLimit(clientKey(request));
    if (!rate.allowed) {
      return jsonResponse(
        {
          ok: false,
          error:
            rate.reason === "burst"
              ? "rate_limit_burst"
              : rate.reason === "daily"
                ? "rate_limit_daily"
                : "rate_limit_monthly",
          message:
            rate.reason === "burst"
              ? "تعداد درخواست‌ها در کوتاه‌ترین بازه بیش از حد مجاز است؛ چند لحظه بعد تلاش کنید."
              : "سقف روزانه/ماهانه درخواست‌ها پر شده است؛ بعداً تلاش کنید.",
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      );
    }

    const cached = getCachedWhois(target);
    if (cached) return jsonResponse(cached);

    const requestUrl = buildMyipMsWhoisUrl({ ...credentials, target });
    const startedAt = Date.now();

    let response: Response;
    try {
      response = await fetch(requestUrl.url, {
        method: "GET",
        headers: {
          accept: "application/json",
          "user-agent": "KodraTools/1.0",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return apiError(504, "دریافت پاسخ از myip.ms به زمان محدود رسید.");
      }
      return apiError(502, "ادامه درخواست به myip.ms ممکن نشد.");
    }

    const text = await response.text();
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      return apiError(502, "پاسخ myip.ms قابل تجزیه به JSON نبود.");
    }

    if (!response.ok) {
      return apiError(502, extractProviderError(payload) ?? "myip.ms درخواست را با خطا پاسخ داد.");
    }

    const providerError = extractProviderError(payload);
    if (providerError) return apiError(502, providerError);

    const result: MyipMsWhoisResult = {
      ok: true,
      target,
      query: requestUrl.query,
      asArray: true,
      data: payload,
      cached: false,
      cachedAt: null,
      source: "myip.ms",
      fetchedAt: new Date().toISOString(),
    };

    setCachedWhois(target, result);
    console.info("[myip-ms] whois completed", {
      target,
      status: response.status,
      durationMs: Date.now() - startedAt,
    });
    return jsonResponse(result);
  } catch (error) {
    return handleRouteError(error, "integrations.myip-ms.whois");
  }
}