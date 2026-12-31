import {
  apiError,
  assertSameOrigin,
  getClientIp,
  handleRouteError,
  jsonResponse,
  readJsonBody,
} from "@/lib/http/api";
import { routeChat, RouterError } from "@/lib/integrations/model-router";
import { checkRateLimit } from "@/lib/rate-limit";
import { aiChatRequestSchema } from "@/lib/validation/ai";
import { firstZodMessage } from "@/lib/validation/auth";

export const dynamic = "force-dynamic";

const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_BODY_BYTES = 64_000;

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    const ip = getClientIp(request) ?? "local";
    const rate = checkRateLimit(`ai-chat:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
    if (!rate.allowed) {
      const response = apiError(429, "تعداد درخواست‌های شما زیاد است؛ کمی بعد دوباره تلاش کنید.");
      response.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return response;
    }

    const raw = await readJsonBody(request, { maxBytes: MAX_BODY_BYTES });
    const parsed = aiChatRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError(400, firstZodMessage(parsed.error));
    }

    const messages = parsed.data.messages.slice(-16).map((message) => ({
      role: message.role,
      content: message.content,
    }));

    const result = await routeChat(parsed.data.model, {
      model: parsed.data.model,
      messages,
      temperature: parsed.data.temperature,
      max_tokens: parsed.data.maxTokens,
    });

    return jsonResponse({
      ok: true,
      id: result.id,
      content: result.content,
      model: result.resolvedModel,
      requestedModel: result.requestedModel,
      provider: result.resolvedProvider,
      usedFallback: result.usedFallback,
      suggested: result.suggested.map((model) => ({
        id: model.id,
        name: model.name,
        type: model.type,
        free: Boolean(model.free),
      })),
      usage: result.usage ?? null,
      choices: result.choices,
    });
  } catch (error) {
    if (error instanceof RouterError) {
      return apiError(error.status, error.message, { code: error.code });
    }
    return handleRouteError(error, "ai.chat");
  }
}
