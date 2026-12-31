// lib/integrations/model-router.ts
// Resolution: requested model -> matching provider -> free fallbacks across providers.
// هیچ‌گاه کلید یا خطای خام ارائه‌دهنده به کاربر برگردانده نمی‌شود.

import { isFreeAiModelId, type ModelInfo } from "@/lib/models/registry";
import { getModelCatalog, type ModelCatalog } from "@/lib/models/server";
import { ProviderError, chat, type ChatRequest, type ChatResponse, type Provider } from "./model-adapter";

export interface RouterResponse extends ChatResponse {
  content: string;
  resolvedProvider: Provider;
  resolvedModel: string;
  requestedModel: string;
  usedFallback: boolean;
  suggested: ModelInfo[];
}

export type ChatAttemptPlan = {
  provider: Provider;
  model: string;
  /** آیا این تلاش همان مدل درخواستی کاربر است؟ */
  requested: boolean;
};

export class RouterError extends Error {
  status: number;
  code: string;
  details: string[];

  constructor(message: string, options: { status?: number; code?: string; details?: string[] } = {}) {
    super(message);
    this.name = "RouterError";
    this.status = options.status ?? 503;
    this.code = options.code ?? "AI_UNAVAILABLE";
    this.details = options.details ?? [];
  }
}

const MAX_ATTEMPTS = 4;

/**
 * ترتیب تلاش‌ها: ابتدا مدل درخواستی روی ارائه‌دهندهٔ متناسب، سپس مدل‌های رایگان
 * FreeAI (که در عمل در دسترس‌اند) و در نهایت مدل‌های رایگان OpenCode.
 */
export function planChatAttempts(
  requestedModel: string,
  catalog: Pick<ModelCatalog, "models" | "freeModels" | "defaultModel">,
): ChatAttemptPlan[] {
  const requested = requestedModel.trim() || catalog.defaultModel;
  const plans: ChatAttemptPlan[] = [];
  const seen = new Set<string>();

  function add(provider: Provider, model: string, isRequested: boolean) {
    const key = `${provider}:${model}`;
    if (!model || seen.has(key)) return;
    seen.add(key);
    plans.push({ provider, model, requested: isRequested });
  }

  if (requested) {
    const known = catalog.models.find((model) => model.id === requested);
    const provider: Provider =
      known?.source === "freeai" || isFreeAiModelId(requested) ? "freeai" : "opencode";
    add(provider, requested, true);
  }

  const freeAiFirst = catalog.freeModels.filter((model) => model.source === "freeai");
  const openCodeNext = catalog.freeModels.filter((model) => model.source === "opencode");
  for (const fallback of [...freeAiFirst, ...openCodeNext]) {
    add(fallback.source === "freeai" ? "freeai" : "opencode", fallback.id, false);
  }

  if (plans.length === 0) {
    add("freeai", "auto/chat:free", false);
    add("opencode", "big-pickle", false);
  }

  return plans.slice(0, MAX_ATTEMPTS);
}

function responseContent(response: ChatResponse): string {
  return (response.choices?.[0]?.message?.content ?? "").trim();
}

export async function routeChat(requested: string, req: ChatRequest): Promise<RouterResponse> {
  const catalog = await getModelCatalog();
  const plans = planChatAttempts(requested, catalog);
  const failures: ProviderError[] = [];
  const details: string[] = [];

  for (const plan of plans) {
    const model = plan.model;
    try {
      const response = await chat(plan.provider, {
        ...req,
        model,
        max_tokens: req.max_tokens ?? 1200,
      });
      const content = responseContent(response);
      if (!content) {
        throw new ProviderError(plan.provider, {
          status: 502,
          code: "EMPTY_RESPONSE",
          message: `[${plan.provider}] empty response for ${model}`,
          userMessage: "مدل پاسخ خالی برگرداند.",
        });
      }
      const fallbackModels = catalog.models
        .filter((item) => item.id !== model && (item.free || item.type === "chat"))
        .slice(0, 8);
      return {
        ...response,
        choices: [
          {
            ...(response.choices?.[0] ?? { index: 0, finish_reason: "stop" }),
            index: 0,
            message: { role: "assistant", content },
          },
        ],
        content,
        resolvedProvider: plan.provider,
        resolvedModel: response.model || model,
        requestedModel: requested || model,
        usedFallback: !plan.requested,
        suggested: plan.requested ? [] : fallbackModels,
      };
    } catch (error) {
      const providerError =
        error instanceof ProviderError
          ? error
          : new ProviderError(plan.provider, {
              message: error instanceof Error ? error.message : String(error),
            });
      failures.push(providerError);
      details.push(`${plan.provider}:${model}:${providerError.status}:${providerError.code}`);
      console.warn(`[ai] attempt failed ${plan.provider}/${model}: ${providerError.status} ${providerError.code}`);
    }
  }

  const allRateLimited = failures.length > 0 && failures.every((failure) => failure.status === 429);
  const anyTimeout = failures.some((failure) => failure.status === 504);
  if (allRateLimited) {
    throw new RouterError("سهمیهٔ مدل‌های رایگان در حال حاضر تمام شده است؛ لطفاً چند دقیقهٔ دیگر دوباره تلاش کنید.", {
      status: 429,
      code: "AI_QUOTA_EXCEEDED",
      details,
    });
  }
  if (anyTimeout) {
    throw new RouterError("پاسخ مدل بیش از حد طول کشید؛ لطفاً دوباره تلاش کنید.", {
      status: 504,
      code: "AI_TIMEOUT",
      details,
    });
  }
  throw new RouterError("هیچ‌یک از مدل‌های هوش مصنوعی در حال حاضر پاسخ ندادند؛ لطفاً کمی بعد دوباره تلاش کنید.", {
    status: 503,
    code: "AI_UNAVAILABLE",
    details,
  });
}
