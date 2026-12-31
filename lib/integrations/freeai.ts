// lib/integrations/freeai.ts
// Server-side adapter for FreeAI API (OpenAI-compatible).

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
  choices: { index: number; message: ChatMessage; finish_reason: string }[];
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

function getBaseUrl(): string {
  return process.env.FREEAI_API_BASE || "https://www.freeai.com/api/v1";
}

function getApiKey(): string {
  const key = process.env.FREEAI_API_KEY;
  if (!key) throw new Error("FREEAI_API_KEY is not set");
  return key;
}

export async function chatCompletion(req: ChatRequest): Promise<ChatResponse> {
  const url = `${getBaseUrl()}/chat/completions`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`FreeAI failed: ${res.status} ${text}`);
  }
  return res.json() as Promise<ChatResponse>;
}
