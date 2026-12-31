// lib/models/registry.ts
// Dynamic model registry backed by OpenCode Inference API.

export interface ModelInfo {
  id: string;
  name: string;
  type: "chat" | "image" | "video" | "audio" | "embedding" | "decision" | "transcription" | "speech";
  endpoint: string;
  provider: string;
}

export const STATIC_MODELS: ModelInfo[] = [
  { id: "gpt-6.3-astra", name: "GPT 6.3 Astra", type: "chat", endpoint: "/inference/openai/v1/responses", provider: "@ai-sdk/openai" },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", type: "chat", endpoint: "/inference/anthropic/v1/messages", provider: "@ai-sdk/anthropic" },
  { id: "gemini-4-argon", name: "Gemini 4 Argon", type: "chat", endpoint: "/inference/google/v1beta/models/gemini-4-argon", provider: "@ai-sdk/google" },
  { id: "kimi-k3", name: "Kimi K3", type: "chat", endpoint: "/inference/openai/v1/chat/completions", provider: "@ai-sdk/openai-compatible" },
  { id: "glm-5.3", name: "GLM 5.3", type: "chat", endpoint: "/inference/openai/v1/chat/completions", provider: "@ai-sdk/openai-compatible" },
  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", type: "chat", endpoint: "/inference/openai/v1/chat/completions", provider: "@ai-sdk/openai-compatible" },
  { id: "gpt-image-2.5-sunburst", name: "GPT Image 2.5 Sunburst", type: "image", endpoint: "/inference/openai/v1/images/generations", provider: "@ai-sdk/openai" },
  { id: "gpt-transcribe", name: "GPT-Transcribe", type: "transcription", endpoint: "/inference/openai/v1/audio/transcriptions", provider: "@ai-sdk/openai" },
  { id: "grok-voice-tts-1.0", name: "Grok Voice TTS 1.0", type: "speech", endpoint: "/inference/openai/v1/audio/speech", provider: "@ai-sdk/openai" },
  { id: "text-embedding-3-small", name: "text-embedding-3-small", type: "embedding", endpoint: "/inference/openai/v1/embeddings", provider: "@ai-sdk/openai-compatible" },
];

export const FREE_MODEL_IDS = new Set([
  "big-pickle", "crux-alpha-free", "muse-ember-1.1-free", "tidepool-alpha-free",
  "iceman-free", "deepseek-v4.1-flash-free", "flint-v1.1-free", "hy4-flash-free",
  "mimo-v2.6-flash-free", "nemotron-3.5-lightning-free", "nemotron-3.5-super-vl-free",
  "jev-1.13-free",
]);

export async function fetchModels(): Promise<ModelInfo[]> {
  const base = process.env.OPENCODE_INFERENCE_BASE || "https://opencode.ai/inference";
  const key = process.env.OPENCODE_API_KEY;
  if (!key) return STATIC_MODELS;
  try {
    const res = await fetch(`${base}/v1/models`, { headers: { Authorization: `Bearer ${key}` } });
    if (!res.ok) return STATIC_MODELS;
    const data = await res.json();
    return Array.isArray(data?.data) ? data.data.map((m: { id: string; name?: string; type?: string; endpoint?: string; provider?: string }) => ({
      id: m.id, name: m.name || m.id, type: m.type || "chat", endpoint: m.endpoint || "", provider: m.provider || "",
    })) : STATIC_MODELS;
  } catch {
    return STATIC_MODELS;
  }
}

export async function getFreeModels(): Promise<ModelInfo[]> {
  const all = await fetchModels();
  return all.filter((m) => FREE_MODEL_IDS.has(m.id));
}
