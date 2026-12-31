/**
 * کاتالوگ مدل‌های سمت سرور: ترکیب مدل‌های OpenCode Inference و FreeAI.
 * کلیدهای API فقط در همین لایه (سمت سرور) خوانده می‌شوند و هرگز به کلاینت نمی‌روند.
 */

import {
  FREEAI_STATIC_MODELS,
  FREE_MODEL_IDS,
  STATIC_MODELS,
  type ModelInfo,
  type ModelType,
} from "./registry";
import {
  isFreeAiConfigured,
  listFreeAiModels,
} from "@/lib/integrations/freeai";
import {
  isOpenCodeConfigured,
  listModels as listOpenCodeModels,
} from "@/lib/integrations/opencode-inference";

export type ProviderStatus = {
  configured: boolean;
  available: boolean;
  modelCount: number;
  freeModelCount: number;
};

export type ModelCatalog = {
  models: ModelInfo[];
  freeModels: ModelInfo[];
  defaultModel: string;
  providers: {
    opencode: ProviderStatus;
    freeai: ProviderStatus;
  };
  fetchedAt: string;
};

const CACHE_TTL_MS = 5 * 60 * 1000;

let cache: { at: number; catalog: ModelCatalog } | null = null;
let inflight: Promise<ModelCatalog> | null = null;

const VALID_TYPES = new Set<ModelType>([
  "chat",
  "image",
  "video",
  "audio",
  "embedding",
  "decision",
  "transcription",
  "speech",
  "realtime",
]);

function normalizeType(value: unknown): ModelType {
  return typeof value === "string" && VALID_TYPES.has(value as ModelType) ? (value as ModelType) : "chat";
}

function displayName(id: string): string {
  return id
    .replace(/^cheaperinference\//, "")
    .replace(/^auto\//, "FreeAI Auto ")
    .replace(/:free$/, "")
    .replace(/[-_/]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function sortModels(models: ModelInfo[]): ModelInfo[] {
  const sourceRank: Record<string, number> = { freeai: 0, opencode: 1 };
  const typeRank: Record<string, number> = { chat: 0, decision: 1 };
  return [...models].sort((a, b) => {
    const freeDelta = Number(Boolean(b.free)) - Number(Boolean(a.free));
    if (freeDelta !== 0) return freeDelta;
    const typeDelta = (typeRank[a.type] ?? 5) - (typeRank[b.type] ?? 5);
    if (typeDelta !== 0) return typeDelta;
    const sourceDelta = (sourceRank[a.source ?? ""] ?? 9) - (sourceRank[b.source ?? ""] ?? 9);
    if (sourceDelta !== 0) return sourceDelta;
    return a.name.localeCompare(b.name);
  });
}

async function buildCatalog(): Promise<ModelCatalog> {
  const opencodeConfigured = isOpenCodeConfigured();
  const freeaiConfigured = isFreeAiConfigured();

  const [opencodeResult, freeaiResult] = await Promise.allSettled([
    opencodeConfigured ? listOpenCodeModels() : Promise.resolve([]),
    freeaiConfigured ? listFreeAiModels() : Promise.resolve([]),
  ]);

  const models: ModelInfo[] = [];
  const seen = new Set<string>();

  let opencodeStatus: ProviderStatus = {
    configured: opencodeConfigured,
    available: false,
    modelCount: 0,
    freeModelCount: 0,
  };
  let freeaiStatus: ProviderStatus = {
    configured: freeaiConfigured,
    available: false,
    modelCount: 0,
    freeModelCount: 0,
  };

  if (freeaiConfigured && freeaiResult.status === "fulfilled" && freeaiResult.value.length > 0) {
    for (const row of freeaiResult.value) {
      if (!row?.id || seen.has(row.id)) continue;
      seen.add(row.id);
      models.push({
        id: row.id,
        name: row.name || displayName(row.id),
        type: "chat",
        endpoint: "/chat/completions",
        provider: "FreeAI",
        source: "freeai",
        free: row.free !== false,
        description: row.description,
      });
    }
    freeaiStatus = {
      configured: true,
      available: true,
      modelCount: freeaiResult.value.length,
      freeModelCount: freeaiResult.value.length,
    };
  }
  // مدل‌های رایگان شناخته‌شدهٔ FreeAI همیشه در کاتالوگ می‌مانند تا در صورت خطای لیست هم قابل انتخاب باشند.
  if (freeaiConfigured) {
    for (const fallback of FREEAI_STATIC_MODELS) {
      if (seen.has(fallback.id)) continue;
      seen.add(fallback.id);
      models.push(fallback);
    }
    freeaiStatus.modelCount = models.filter((model) => model.source === "freeai").length;
    freeaiStatus.freeModelCount = freeaiStatus.modelCount;
  }

  if (opencodeConfigured && opencodeResult.status === "fulfilled" && opencodeResult.value.length > 0) {
    let count = 0;
    let freeCount = 0;
    for (const row of opencodeResult.value) {
      if (!row?.id) continue;
      const key = `opencode:${row.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const free = FREE_MODEL_IDS.has(row.id);
      count += 1;
      if (free && normalizeType(row.type) === "chat") freeCount += 1;
      models.push({
        id: row.id,
        name: row.name || displayName(row.id),
        type: normalizeType(row.type),
        endpoint: "/openai/v1/chat/completions",
        provider: row.owned_by || "OpenCode",
        source: "opencode",
        free,
        description: row.description,
      });
    }
    opencodeStatus = {
      configured: true,
      available: true,
      modelCount: count,
      freeModelCount: freeCount,
    };
  } else if (opencodeConfigured) {
    // اگر لیست آنلاین نیامد، حداقل مدل‌های ثابت شناخته‌شده را نشان می‌دهیم.
    for (const fallback of STATIC_MODELS) {
      if (seen.has(fallback.id)) continue;
      seen.add(fallback.id);
      models.push({ ...fallback, free: FREE_MODEL_IDS.has(fallback.id) });
    }
    opencodeStatus.modelCount = models.filter((model) => model.source === "opencode").length;
    opencodeStatus.freeModelCount = models.filter((model) => model.source === "opencode" && model.free).length;
  }

  const sorted = sortModels(models);
  const freeModels = sorted.filter((model) => model.free);
  const defaultModel =
    freeModels.find((model) => model.source === "freeai" && model.id === "auto/chat:free")?.id ??
    freeModels.find((model) => model.source === "freeai")?.id ??
    freeModels.find((model) => model.type === "chat")?.id ??
    sorted.find((model) => model.type === "chat")?.id ??
    sorted[0]?.id ??
    "";

  return {
    models: sorted,
    freeModels,
    defaultModel,
    providers: { opencode: opencodeStatus, freeai: freeaiStatus },
    fetchedAt: new Date().toISOString(),
  };
}

/** کاتالوگ مدل‌ها با کش کوتاه‌مدت؛ درخواست‌های هم‌زمان یک Promise مشترک می‌گیرند. */
export async function getModelCatalog(options?: { force?: boolean }): Promise<ModelCatalog> {
  const now = Date.now();
  if (!options?.force && cache && now - cache.at < CACHE_TTL_MS) return cache.catalog;
  if (!options?.force && inflight) return inflight;
  const task = buildCatalog()
    .then((catalog) => {
      cache = { at: Date.now(), catalog };
      return catalog;
    })
    .finally(() => {
      inflight = null;
    });
  inflight = task;
  return task;
}

export function resetModelCatalogCacheForTests(): void {
  cache = null;
  inflight = null;
}
