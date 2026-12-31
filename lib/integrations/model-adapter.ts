// lib/integrations/model-adapter.ts
// Unified model adapter interface for all providers.

import { chatCompletion as ocChat, type ChatRequest, type ChatResponse } from "./opencode-inference";
import { chatCompletion as freeaiChat } from "./freeai";

export type { ChatRequest, ChatResponse };
export { ProviderError } from "./provider-error";

export type Provider = "opencode" | "freeai";

export async function chat(provider: Provider, req: ChatRequest): Promise<ChatResponse> {
  switch (provider) {
    case "opencode":
      return ocChat(req);
    case "freeai":
      return freeaiChat(req);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

export const PROVIDERS_LIST: Provider[] = ["opencode", "freeai"];
