/**
 * خطای ساختاریافتهٔ ارائه‌دهنده‌های مدل (OpenCode / FreeAI).
 * پیام خام ارائه‌دهنده فقط برای تشخیص و لاگ داخلی نگه داشته می‌شود و هرگز
 * کلید یا هدرهای احراز هویت را شامل نمی‌شود؛ پیام کاربرپسند جداگانه ساخته می‌شود.
 */
export class ProviderError extends Error {
  provider: string;
  status: number;
  code: string;
  retryable: boolean;
  userMessage: string;
  rawMessage: string;

  constructor(
    provider: string,
    options: {
      status?: number;
      code?: string;
      message: string;
      userMessage?: string;
      retryable?: boolean;
    },
  ) {
    super(options.message);
    this.name = "ProviderError";
    this.provider = provider;
    this.status = options.status ?? 502;
    this.code = options.code ?? "PROVIDER_ERROR";
    this.rawMessage = options.message.slice(0, 600);
    this.retryable = options.retryable ?? true;
    this.userMessage = options.userMessage ?? "سرویس هوش مصنوعی در حال حاضر پاسخ نداد.";
  }
}

function extractProviderMessage(bodyText: string): { message: string; code: string } {
  const trimmed = bodyText.trim();
  if (!trimmed) return { message: "", code: "" };
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object") {
      const record = parsed as Record<string, unknown>;
      const nestedError = record.error;
      if (typeof nestedError === "string") return { message: nestedError, code: "" };
      if (nestedError && typeof nestedError === "object") {
        const err = nestedError as Record<string, unknown>;
        const message =
          typeof err.message === "string" ? err.message : typeof record.message === "string" ? record.message : "";
        const code =
          typeof err.type === "string"
            ? err.type
            : typeof err.code === "string"
              ? err.code
              : typeof record.code === "string"
                ? record.code
                : "";
        return { message: message || trimmed, code };
      }
      if (typeof record.message === "string") return { message: record.message, code: typeof record.code === "string" ? record.code : "" };
    }
  } catch {
    /* بدنه غیر JSON است؛ متن خام بریده می‌شود */
  }
  return { message: trimmed.slice(0, 400), code: "" };
}

/** تبدیل پاسخ ناموفق HTTP ارائه‌دهنده به ProviderError با پیام کاربرپسند فارسی. */
export function providerErrorFromResponse(provider: string, status: number, bodyText: string): ProviderError {
  const { message, code } = extractProviderMessage(bodyText);
  const haystack = `${code} ${message}`.toLowerCase();

  if (status === 429 || haystack.includes("usage limit") || haystack.includes("rate limit") || haystack.includes("quota")) {
    return new ProviderError(provider, {
      status: 429,
      code: code || "RATE_LIMITED",
      message: `[${provider}] ${status}: ${message}`,
      userMessage: "سهمیهٔ مدل‌های رایگان این سرویس موقتاً تمام شده است.",
      retryable: true,
    });
  }
  if (status === 402 || haystack.includes("balance") || haystack.includes("insufficient")) {
    return new ProviderError(provider, {
      status: 402,
      code: code || "NO_BALANCE",
      message: `[${provider}] ${status}: ${message}`,
      userMessage: "اعتبار سرویس برای این مدل کافی نیست.",
      retryable: false,
    });
  }
  if (status === 401 || status === 403) {
    return new ProviderError(provider, {
      status,
      code: code || "UNAUTHORIZED",
      message: `[${provider}] ${status}: ${message}`,
      userMessage: "کلید دسترسی سرویس هوش مصنوعی معتبر نیست.",
      retryable: false,
    });
  }
  if (status === 404) {
    return new ProviderError(provider, {
      status,
      code: code || "MODEL_NOT_FOUND",
      message: `[${provider}] ${status}: ${message}`,
      userMessage: "مدل درخواستی در این سرویس پیدا نشد.",
      retryable: false,
    });
  }
  if (status >= 400 && status < 500) {
    return new ProviderError(provider, {
      status,
      code: code || "BAD_REQUEST",
      message: `[${provider}] ${status}: ${message}`,
      userMessage: "درخواست به مدل نامعتبر بود.",
      retryable: false,
    });
  }
  return new ProviderError(provider, {
    status: status >= 500 ? 502 : 503,
    code: code || "PROVIDER_UNAVAILABLE",
    message: `[${provider}] ${status}: ${message}`,
    userMessage: "سرویس مدل موقتاً در دسترس نیست.",
    retryable: true,
  });
}

/** تبدیل خطای شبکه/تایم‌اوت fetch به ProviderError یکدست. */
export function providerErrorFromException(provider: string, error: unknown): ProviderError {
  if (error instanceof ProviderError) return error;
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);
  if (name === "TimeoutError" || name === "AbortError" || message.toLowerCase().includes("aborted")) {
    return new ProviderError(provider, {
      status: 504,
      code: "TIMEOUT",
      message: `[${provider}] timeout: ${message}`,
      userMessage: "پاسخ مدل بیش از حد طول کشید.",
      retryable: true,
    });
  }
  return new ProviderError(provider, {
    status: 503,
    code: "NETWORK_ERROR",
    message: `[${provider}] fetch failed: ${message}`,
    userMessage: "ارتباط با سرویس مدل برقرار نشد.",
    retryable: true,
  });
}
