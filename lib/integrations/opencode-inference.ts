// lib/integrations/opencode-inference.ts
// Server-side adapter for OpenCode Inference API (OpenAI-compatible chat completions).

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
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number; cost?: number };
}

const REQUEST_TIMEOUT_MS = 45_000;

function getBaseUrl(): string {
  return (process.env.OPENCODE_INFERENCE_BASE || "https://opencode.ai/inference").replace(/\/+$/, "");
}

function getApiKey(): string {
  const key = process.env.OPENCODE_API_KEY;
  if (!key) throw new Error("OPENCODE_API_KEY is not set");
  return key;
}

export function isOpenCodeConfigured(): boolean {
  return Boolean(process.env.OPENCODE_API_KEY?.trim());
}

export async function chatCompletion(req: ChatRequest): Promise<ChatResponse> {
  const url = `${getBaseUrl()}/openai/v1/chat/completions`;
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
      throw providerErrorFromResponse("opencode", res.status, text);
    }
    return (await res.json()) as ChatResponse;
  } catch (error) {
    throw providerErrorFromException("opencode", error);
  }
}

export type OpenCodeModelRow = {
  id: string;
  name?: string;
  type?: string;
  owned_by?: string;
  description?: string;
};

export async function listModels(): Promise<OpenCodeModelRow[]> {
  const url = `${getBaseUrl()}/v1/models`;
  try {
    const res = await fetch(url, {
      headers: { "Authorization": `Bearer ${getApiKey()}` },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw providerErrorFromResponse("opencode", res.status, text);
    }
    const data = (await res.json()) as { data?: OpenCodeModelRow[] };
    return Array.isArray(data?.data) ? data.data : [];
  } catch (error) {
    throw providerErrorFromException("opencode", error);
  }
}
