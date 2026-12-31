// lib/integrations/freeai.ts
// Server-side adapter for FreeAI API (OpenAI-compatible, free models).

import { providerErrorFromException, providerErrorFromResponse } from "./provider-error";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
}

export interface ChatResponse {
  id: string;
  model: string;
  choices: { index: number; message: ChatMessage & { reasoning?: string }; finish_reason: string }[];
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

const REQUEST_TIMEOUT_MS = 60_000;

function getBaseUrl(): string {
  return (process.env.FREEAI_API_BASE || "https://www.freeai.com/api/v1").replace(/\/+$/, "");
}

function getApiKey(): string {
  const key = process.env.FREEAI_API_KEY;
  if (!key) throw new Error("FREEAI_API_KEY is not set");
  return key;
}

export function isFreeAiConfigured(): boolean {
  return Boolean(process.env.FREEAI_API_KEY?.trim());
}

export async function chatCompletion(req: ChatRequest): Promise<ChatResponse> {
  const url = `${getBaseUrl()}/chat/completions`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${getApiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw providerErrorFromResponse("freeai", res.status, text);
    }
    return (await res.json()) as ChatResponse;
  } catch (error) {
    throw providerErrorFromException("freeai", error);
  }
}

export type FreeAiModelRow = {
  id: string;
  name?: string;
  description?: string;
  context_length?: number;
  free?: boolean;
};

export async function listFreeAiModels(): Promise<FreeAiModelRow[]> {
  const url = `${getBaseUrl()}/models`;
  try {
    const res = await fetch(url, {
      headers: { "Authorization": `Bearer ${getApiKey()}` },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw providerErrorFromResponse("freeai", res.status, text);
    }
    const data = (await res.json()) as { data?: FreeAiModelRow[] };
    return Array.isArray(data?.data) ? data.data : [];
  } catch (error) {
    throw providerErrorFromException("freeai", error);
  }
}
