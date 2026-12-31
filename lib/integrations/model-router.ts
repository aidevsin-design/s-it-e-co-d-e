// lib/integrations/model-router.ts
// Resolution: requested model -> try provider -> if unavailable, suggest existing / fallback to FreeAI.

import { fetchModels, getFreeModels, type ModelInfo } from "@/lib/models/registry";
import { chat, type ChatRequest, type ChatResponse, type Provider } from "./model-adapter";

export interface RouterResponse extends ChatResponse {
  resolvedProvider: Provider;
  usedFallback: boolean;
  suggested: ModelInfo[];
}

export async function routeChat(
  requested: string,
  req: ChatRequest,
): Promise<RouterResponse> {
  const models = await fetchModels();
  const free = await getFreeModels();
  const availableIds = new Set(models.map((m) => m.id));

  // 1. requested model available on OpenCode?
  if (availableIds.has(requested)) {
    const r = await chat("opencode", { ...req, model: requested });
    return { ...r, resolvedProvider: "opencode", usedFallback: false, suggested: [] };
  }

  // 2. try FreeAI directly (it accepts model names its own)
  try {
    const r = await chat("freeai", { ...req, model: requested });
    return { ...r, resolvedProvider: "freeai", usedFallback: false, suggested: [] };
  } catch {
    // 3. suggest existing models
    const candidates = models.slice(0, 10);
    // 4. finally fall back to a free model on OpenCode, then FreeAI
    const fallback = free[0] ?? models[0];
    if (fallback) {
      try {
        const r = await chat("opencode", { ...req, model: fallback.id });
        return { ...r, resolvedProvider: "opencode", usedFallback: true, suggested: candidates };
      } catch {
        const r2 = await chat("freeai", { ...req, model: fallback.id });
        return { ...r2, resolvedProvider: "freeai", usedFallback: true, suggested: candidates };
      }
    }
    throw new Error("No model available");
  }
}
