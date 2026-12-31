// lib/integrations/opencode-inference.ts
// Server-side adapter for OpenCode Inference API (OpenAI-compatible chat completions).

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
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number; cost?: number };
}

function getBaseUrl(): string {
  return process.env.OPENCODE_INFERENCE_BASE || "https://opencode.ai/inference";
}

function getApiKey(): string {
  const key = process.env.OPENCODE_API_KEY;
  if (!key) throw new Error("OPENCODE_API_KEY is not set");
  return key;
}

export async function chatCompletion(req: ChatRequest): Promise<ChatResponse> {
  const url = `${getBaseUrl()}/openai/v1/chat/completions`;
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
    throw new Error(`OpenCode inference failed: ${res.status} ${text}`);
  }
  return res.json() as Promise<ChatResponse>;
}

export async function listModels(): Promise<unknown> {
  const url = `${getBaseUrl()}/v1/models`;
  const res = await fetch(url, {
    headers: { "Authorization": `Bearer ${getApiKey()}` },
  });
  if (!res.ok) throw new Error(`Model list failed: ${res.status}`);
  return res.json();
}
