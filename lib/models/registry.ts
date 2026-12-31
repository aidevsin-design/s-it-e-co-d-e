// lib/models/registry.ts
// کاتالوگ مدل‌ها (client-safe): فقط دادهٔ ثابت و کمک‌تابع‌های خالص.
// فراخوانی شبکه‌ای سرویس‌های مدل فقط سمت سرور در lib/models/server.ts انجام می‌شود.

export type ModelType =
  | "chat"
  | "image"
  | "video"
  | "audio"
  | "embedding"
  | "decision"
  | "transcription"
  | "speech"
  | "realtime";

export type ModelSource = "opencode" | "freeai";

export interface ModelInfo {
  id: string;
  name: string;
  type: ModelType;
  endpoint: string;
  provider: string;
  /** ارائه‌دهنده‌ای که این مدل از طریق آن اجرا می‌شود. */
  source?: ModelSource;
  /** مدل‌های رایگان بدون نیاز به اعتبار/اشتراک. */
  free?: boolean;
  description?: string;
}

export const STATIC_MODELS: ModelInfo[] = [
  { id: "gpt-6.3-astra", name: "GPT 6.3 Astra", type: "chat", endpoint: "/inference/openai/v1/responses", provider: "@ai-sdk/openai", source: "opencode", free: false },
  { id: "claude-sonnet-5-6", name: "Claude Sonnet 5.6", type: "chat", endpoint: "/inference/anthropic/v1/messages", provider: "@ai-sdk/anthropic", source: "opencode", free: false },
  { id: "gemini-4-argon", name: "Gemini 4 Argon", type: "chat", endpoint: "/inference/google/v1beta/models/gemini-4-argon", provider: "@ai-sdk/google", source: "opencode", free: false },
  { id: "kimi-k3", name: "Kimi K3", type: "chat", endpoint: "/inference/openai/v1/chat/completions", provider: "@ai-sdk/openai-compatible", source: "opencode", free: false },
  { id: "glm-5.3", name: "GLM 5.3", type: "chat", endpoint: "/inference/openai/v1/chat/completions", provider: "@ai-sdk/openai-compatible", source: "opencode", free: false },
  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", type: "chat", endpoint: "/inference/openai/v1/chat/completions", provider: "@ai-sdk/openai-compatible", source: "opencode", free: false },
  { id: "gpt-image-2.5-sunburst", name: "GPT Image 2.5 Sunburst", type: "image", endpoint: "/inference/openai/v1/images/generations", provider: "@ai-sdk/openai", source: "opencode", free: false },
  { id: "gpt-transcribe", name: "GPT-Transcribe", type: "transcription", endpoint: "/inference/openai/v1/audio/transcriptions", provider: "@ai-sdk/openai", source: "opencode", free: false },
  { id: "grok-voice-tts-1.0", name: "Grok Voice TTS 1.0", type: "speech", endpoint: "/inference/openai/v1/audio/speech", provider: "@ai-sdk/openai", source: "opencode", free: false },
  { id: "text-embedding-3-small", name: "text-embedding-3-small", type: "embedding", endpoint: "/inference/openai/v1/embeddings", provider: "@ai-sdk/openai-compatible", source: "opencode", free: false },
];

/** فهرست مدل‌های رایگان OpenCode Inference (طبق /v1/models). */
export const FREE_MODEL_IDS = new Set([
  "big-pickle",
  "mimo-v2.6-flash-free",
  "deepseek-v4.1-flash-free",
  "iceman-free",
  "nemotron-3.5-super-vl-free",
  "nemotron-3.5-lightning-free",
  "hy4-flash-free",
  "muse-ember-1.1-free",
  "flint-v1.1-free",
  "crux-alpha-free",
  "jev-1.13-free",
]);

/** مدل‌های رایگان FreeAI که حتی اگر لیست آنلاین در دسترس نباشد قابل استفاده‌اند. */
export const FREEAI_STATIC_MODELS: ModelInfo[] = [
  {
    id: "auto/chat:free",
    name: "FreeAI Auto Chat",
    type: "chat",
    endpoint: "/chat/completions",
    provider: "FreeAI",
    source: "freeai",
    free: true,
    description: "بهترین مدل رایگان در دسترس برای گفتگوی عمومی",
  },
  {
    id: "auto/coding:free",
    name: "FreeAI Auto Coding",
    type: "chat",
    endpoint: "/chat/completions",
    provider: "FreeAI",
    source: "freeai",
    free: true,
    description: "بهترین مدل رایگان برای کدنویسی و وظایف فنی",
  },
  {
    id: "auto/reasoning:free",
    name: "FreeAI Auto Reasoning",
    type: "chat",
    endpoint: "/chat/completions",
    provider: "FreeAI",
    source: "freeai",
    free: true,
    description: "مدل رایگان برای استدلال و مسائل چندمرحله‌ای",
  },
  {
    id: "cheaperinference/glyph-cluster",
    name: "Glyph Cluster",
    type: "chat",
    endpoint: "/chat/completions",
    provider: "FreeAI",
    source: "freeai",
    free: true,
  },
  {
    id: "cheaperinference/flint-v1.1",
    name: "Flint v1.1",
    type: "chat",
    endpoint: "/chat/completions",
    provider: "FreeAI",
    source: "freeai",
    free: true,
  },
];

export function isFreeModelId(id: string): boolean {
  return FREE_MODEL_IDS.has(id) || FREEAI_STATIC_MODELS.some((model) => model.id === id);
}

export function isFreeAiModelId(id: string): boolean {
  return id.startsWith("auto/") || id.startsWith("cheaperinference/") || FREEAI_STATIC_MODELS.some((model) => model.id === id);
}

export function findCatalogModel(models: ModelInfo[], id: string): ModelInfo | null {
  return models.find((model) => model.id === id) ?? null;
}
