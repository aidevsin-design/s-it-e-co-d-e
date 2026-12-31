"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  MessageSquareText,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { ModelInfo } from "@/lib/models/registry";
import { cn } from "@/lib/utils";

type ProviderStatus = {
  configured: boolean;
  available: boolean;
  modelCount: number;
  freeModelCount: number;
};

type CatalogPayload = {
  ok?: boolean;
  models?: ModelInfo[];
  freeModels?: ModelInfo[];
  defaultModel?: string;
  providers?: {
    opencode: ProviderStatus;
    freeai: ProviderStatus;
  };
  error?: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  provider?: string;
  requestedModel?: string;
  usedFallback?: boolean;
};

type ChatPayload = {
  ok?: boolean;
  content?: string;
  model?: string;
  requestedModel?: string;
  provider?: string;
  usedFallback?: boolean;
  error?: string;
};

const QUICK_PROMPTS: Record<"fa" | "en", string[]> = {
  fa: [
    "یک مفهوم پیچیده را ساده توضیح بده",
    "برای فروشگاه دیجیتال چه ابزاری پیشنهاد می‌دهی؟",
    "یک متن تبلیغاتی جذاب برای محصولم بنویس",
    "چطور سئوی سایت را بهتر کنم؟",
  ],
  en: [
    "Explain a complex concept in simple terms",
    "Which tools do you recommend for a digital store?",
    "Write a catchy promo text for my product",
    "How can I improve my site's SEO?",
  ],
};

const COPY = {
  fa: {
    eyebrow: "دستیار هوشمند کُدرا",
    title: "گفتگو با مدل‌های هوش مصنوعی",
    lead: "پرسش‌هایت را از مدل‌های رایگان بپرس؛ پاسخ‌ها به‌صورت زنده از سرویس مدل گرفته می‌شوند و در صورت در دسترس نبودن مدل انتخابی، سرور به‌صورت خودکار مدل رایگان جایگزین را امتحان می‌کند.",
    back: "بازگشت به فروشگاه",
    tools: "ابزارها",
    newChat: "گفتگوی جدید",
    clear: "پاک کردن گفتگو",
    model: "مدل",
    freeModels: "مدل‌های رایگان",
    otherModels: "سایر مدل‌ها",
    free: "رایگان",
    needsCredit: "نیازمند اعتبار",
    composerLabel: "پیام به دستیار",
    composerPlaceholder: "پیامی بنویس یا یکی از پیشنهادها را انتخاب کن…",
    send: "ارسال پیام",
    sending: "در حال دریافت پاسخ…",
    enterHint: "Enter برای ارسال · Shift+Enter برای خط جدید",
    rateHint: "محدودیت نرخ: ۲۰ درخواست در هر ۵ دقیقه برای هر IP. گفتگو فقط در همین مرورگر نگه داشته می‌شود و روی سرور ذخیره نمی‌شود.",
    welcomeTitle: "سلام 👋",
    welcomeLead: "امروز چطور می‌توانم کمکت کنم؟",
    welcomeSub: "یکی از پیشنهادهای زیر را انتخاب کن یا پیام خودت را بنویس.",
    loadingCatalog: "در حال دریافت فهرست مدل‌ها از سرور…",
    retry: "تلاش دوباره",
    catalogError: "دریافت فهرست مدل‌ها ناموفق بود.",
    noProviders: "هیچ سرویس مدلی روی سرور پیکربندی نشده است؛ تا تنظیم کلیدهای سرویس، امکان گفتگو وجود ندارد و هیچ پاسخ ساختگی نمایش داده نمی‌شود.",
    noModels: "مدلی برای استفاده در دسترس نیست.",
    providerFreeai: "FreeAI",
    providerOpencode: "OpenCode",
    connected: "متصل",
    configuredUnavailable: "پیکربندی‌شده، لیست مدل‌ها دریافت نشد",
    notConfigured: "پیکربندی نشده",
    freeCount: "{count} مدل رایگان",
    modelCount: "{count} مدل",
    fallbackNote: "مدل درخواستی «{requested}» در دسترس نبود؛ پاسخ با «{model}» از {provider} دریافت شد.",
    answeredBy: "{provider} · {model}",
    errorGeneric: "ارسال پیام ناموفق بود. لطفاً دوباره تلاش کنید.",
    networkError: "ارتباط با سرور برقرار نشد.",
    you: "شما",
    assistant: "دستیار",
  },
  en: {
    eyebrow: "Kodra AI assistant",
    title: "Chat with AI models",
    lead: "Ask the free models anything. Replies come live from the model service; if your selected model is unavailable, the server automatically tries a free fallback model.",
    back: "Back to store",
    tools: "Tools",
    newChat: "New chat",
    clear: "Clear chat",
    model: "Model",
    freeModels: "Free models",
    otherModels: "Other models",
    free: "Free",
    needsCredit: "Requires credit",
    composerLabel: "Message to the assistant",
    composerPlaceholder: "Type a message or pick a suggestion…",
    send: "Send message",
    sending: "Waiting for reply…",
    enterHint: "Enter to send · Shift+Enter for a new line",
    rateHint: "Rate limit: 20 requests per 5 minutes per IP. The conversation stays in this browser and is not stored on the server.",
    welcomeTitle: "Hello 👋",
    welcomeLead: "How can I help you today?",
    welcomeSub: "Pick one of the suggestions below or write your own message.",
    loadingCatalog: "Fetching the model list from the server…",
    retry: "Try again",
    catalogError: "Could not fetch the model list.",
    noProviders: "No model provider is configured on the server yet. Chat stays off until service keys are set — no fake replies are shown.",
    noModels: "No model is available to use.",
    providerFreeai: "FreeAI",
    providerOpencode: "OpenCode",
    connected: "Connected",
    configuredUnavailable: "Configured, model list unavailable",
    notConfigured: "Not configured",
    freeCount: "{count} free models",
    modelCount: "{count} models",
    fallbackNote: "Requested model “{requested}” was unavailable; answered by “{model}” via {provider}.",
    answeredBy: "{provider} · {model}",
    errorGeneric: "Could not send the message. Please try again.",
    networkError: "Could not reach the server.",
    you: "You",
    assistant: "Assistant",
  },
} as const;

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

function messageId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

type CatalogResult =
  | { ok: true; data: CatalogPayload }
  | { ok: false; error: string };

export function AiChatPage({ initialPrompt = "" }: { initialPrompt?: string }) {
  const { lang } = useStore();
  const copy = COPY[lang];

  const [catalog, setCatalog] = useState<CatalogPayload | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(initialPrompt);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const fetchCatalog = useCallback(async (): Promise<CatalogResult> => {
    try {
      const res = await fetch("/api/ai/models", { cache: "no-store" });
      const data = (await res.json()) as CatalogPayload;
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || copy.catalogError };
      }
      return { ok: true, data };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error && err.message ? err.message : copy.catalogError,
      };
    }
  }, [copy.catalogError]);

  const applyCatalog = useCallback((data: CatalogPayload) => {
    setCatalog(data);
    setCatalogError(null);
    setSelectedModel((current) => {
      if (current && data.models?.some((model) => model.id === current)) return current;
      return data.defaultModel || data.models?.[0]?.id || "";
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await fetchCatalog();
      if (cancelled) return;
      if (result.ok) applyCatalog(result.data);
      else setCatalogError(result.error);
      setCatalogLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [applyCatalog, fetchCatalog]);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    const result = await fetchCatalog();
    if (result.ok) applyCatalog(result.data);
    else setCatalogError(result.error);
    setCatalogLoading(false);
  }, [applyCatalog, fetchCatalog]);

  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  const models = useMemo(() => catalog?.models ?? [], [catalog]);
  const freeModels = useMemo(
    () => models.filter((model) => model.free && model.type === "chat"),
    [models],
  );
  const otherModels = useMemo(
    () => models.filter((model) => !(model.free && model.type === "chat")),
    [models],
  );
  const providerEntries = useMemo(() => {
    if (!catalog?.providers) return [];
    return [
      { key: "freeai", label: copy.providerFreeai, status: catalog.providers.freeai },
      { key: "opencode", label: copy.providerOpencode, status: catalog.providers.opencode },
    ];
  }, [catalog, copy.providerFreeai, copy.providerOpencode]);
  const anyProviderConfigured = providerEntries.some((entry) => entry.status.configured);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || sending) return;
      if (!selectedModel) {
        setError(catalogError ?? copy.noModels);
        return;
      }

      const userMessage: ChatMessage = { id: messageId(), role: "user", content: text };
      const nextHistory = [...messages, userMessage].slice(-16);
      setSending(true);
      setError(null);
      setInput("");

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: selectedModel,
            messages: nextHistory.map((message) => ({ role: message.role, content: message.content })),
          }),
        });
        const data = (await res.json()) as ChatPayload;
        if (!res.ok || !data.ok || typeof data.content !== "string" || !data.content.trim()) {
          throw new Error(data.error || copy.errorGeneric);
        }
        const assistantMessage: ChatMessage = {
          id: messageId(),
          role: "assistant",
          content: data.content,
          model: data.model,
          provider: data.provider,
          requestedModel: data.requestedModel,
          usedFallback: Boolean(data.usedFallback),
        };
        setMessages([...nextHistory, assistantMessage]);
      } catch (err) {
        const message = err instanceof Error && err.message ? err.message : copy.networkError;
        setError(message);
        setInput(text);
        inputRef.current?.focus();
      } finally {
        setSending(false);
      }
    },
    [catalogError, copy, messages, selectedModel, sending],
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (!sending) void sendMessage(input);
    }
  }

  function resetChat() {
    setMessages([]);
    setError(null);
    setInput("");
    inputRef.current?.focus();
  }

  function providerStatusLabel(status: ProviderStatus): string {
    if (!status.configured) return copy.notConfigured;
    if (status.available) return copy.connected;
    return copy.configuredUnavailable;
  }

  return (
    <main className="ai-page" id="main-content">
      <section className="ai-hero">
        <div className="s-container">
          <span className="s-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h1 className="ai-title">{copy.title}</h1>
          <p className="ai-lead">{copy.lead}</p>
          <div className="ai-hero-actions">
            <Link href="/tools" className="s-btn s-btn--soft s-btn--sm">
              <ArrowLeft size={15} className="s-flip-rtl" aria-hidden="true" />
              {copy.tools}
            </Link>
            <Link href="/products?cat=api" className="s-btn s-btn--ghost s-btn--sm">
              <BrainCircuit size={15} aria-hidden="true" />
              {copy.back}
            </Link>
          </div>
        </div>
      </section>

      <section className="s-container ai-body">
        <div className="ai-status-grid" aria-label={copy.model}>
          {catalogLoading && !catalog ? (
            <div className="ai-status is-loading" role="status">
              <Cpu size={16} aria-hidden="true" />
              <span>{copy.loadingCatalog}</span>
            </div>
          ) : (
            providerEntries.map((entry) => {
              const tone = !entry.status.configured
                ? "off"
                : entry.status.available
                  ? "ok"
                  : "warn";
              return (
                <div key={entry.key} className={cn("ai-status", `is-${tone}`)}>
                  {tone === "ok" ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : tone === "warn" ? (
                    <AlertTriangle size={16} aria-hidden="true" />
                  ) : (
                    <WifiOff size={16} aria-hidden="true" />
                  )}
                  <div>
                    <strong>{entry.label}</strong>
                    <span>{providerStatusLabel(entry.status)}</span>
                  </div>
                  {entry.status.available && (
                    <span className="ai-status-count">
                      {entry.status.freeModelCount > 0
                        ? fill(copy.freeCount, { count: entry.status.freeModelCount })
                        : fill(copy.modelCount, { count: entry.status.modelCount })}
                    </span>
                  )}
                </div>
              );
            })
          )}
          {catalogError && (
            <button type="button" className="ai-status ai-status-retry" onClick={() => void loadCatalog()}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>{copy.retry}</span>
            </button>
          )}
        </div>

        {!catalogLoading && !catalogError && catalog && !anyProviderConfigured && (
          <div className="ai-banner is-warn" role="status">
            <AlertTriangle size={17} aria-hidden="true" />
            <p>{copy.noProviders}</p>
          </div>
        )}
        {catalogError && (
          <div className="ai-banner is-danger" role="alert">
            <AlertTriangle size={17} aria-hidden="true" />
            <p>{catalogError}</p>
          </div>
        )}

        <div className="ai-shell">
          <aside className="ai-side">
            <div className="ai-side-block">
              <label htmlFor="ai-model-select" className="ai-side-label">
                <Cpu size={15} aria-hidden="true" />
                {copy.model}
              </label>
              <select
                id="ai-model-select"
                className="ai-model-select"
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
                disabled={models.length === 0 || sending}
              >
                {models.length === 0 && <option value="">—</option>}
                {freeModels.length > 0 && (
                  <optgroup label={copy.freeModels}>
                    {freeModels.map((model) => (
                      <option key={`${model.source ?? "x"}-${model.id}`} value={model.id}>
                        {model.name} · {model.source === "freeai" ? "FreeAI" : "OpenCode"}
                      </option>
                    ))}
                  </optgroup>
                )}
                {otherModels.length > 0 && (
                  <optgroup label={copy.otherModels}>
                    {otherModels.map((model) => (
                      <option key={`${model.source ?? "x"}-${model.id}`} value={model.id}>
                        {model.name} ({model.free ? copy.free : copy.needsCredit})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              {selectedModel && models.length > 0 && (
                <p className="ai-side-hint" dir="ltr">
                  {selectedModel}
                </p>
              )}
            </div>

            <div className="ai-side-actions">
              <button type="button" className="ai-side-btn" onClick={resetChat} disabled={sending || (messages.length === 0 && !error)}>
                <Trash2 size={15} aria-hidden="true" />
                {copy.clear}
              </button>
              <button
                type="button"
                className="ai-side-btn"
                onClick={() => {
                  resetChat();
                }}
                disabled={sending}
              >
                <Plus size={15} aria-hidden="true" />
                {copy.newChat}
              </button>
            </div>

            <p className="ai-side-note">{copy.rateHint}</p>
          </aside>

          <section className="ai-chat" aria-label={copy.welcomeLead}>
            <div className="ai-messages" ref={messagesRef} aria-live="polite">
              {messages.length === 0 && !sending ? (
                <div className="ai-welcome">
                  <span className="ai-welcome-avatar" aria-hidden="true">
                    <Sparkles size={24} />
                  </span>
                  <h2>{copy.welcomeTitle}</h2>
                  <p className="ai-welcome-lead">{copy.welcomeLead}</p>
                  <p className="ai-welcome-sub">{copy.welcomeSub}</p>
                  <div className="ai-prompts">
                    {QUICK_PROMPTS[lang].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="ai-prompt"
                        disabled={!selectedModel || sending}
                        onClick={() => {
                          setInput(prompt);
                          inputRef.current?.focus();
                        }}
                      >
                        <Plus size={14} aria-hidden="true" />
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((message) => (
                  <article
                    key={message.id}
                    className={cn("ai-msg", message.role === "user" ? "is-user" : "is-assistant")}
                  >
                    <div className="ai-msg-head">
                      <span className="ai-msg-role">
                        {message.role === "user" ? (
                          <MessageSquareText size={14} aria-hidden="true" />
                        ) : (
                          <Sparkles size={14} aria-hidden="true" />
                        )}
                        {message.role === "user" ? copy.you : copy.assistant}
                      </span>
                      {message.role === "assistant" && message.model && (
                        <span className="ai-msg-model" dir="ltr">
                          {fill(copy.answeredBy, {
                            provider: message.provider === "freeai" ? "FreeAI" : "OpenCode",
                            model: message.model,
                          })}
                        </span>
                      )}
                    </div>
                    <p className="ai-msg-content">{message.content}</p>
                    {message.role === "assistant" && message.usedFallback && (
                      <p className="ai-msg-fallback">
                        <AlertTriangle size={13} aria-hidden="true" />
                        {fill(copy.fallbackNote, {
                          requested: message.requestedModel || "—",
                          model: message.model || "—",
                          provider: message.provider === "freeai" ? "FreeAI" : "OpenCode",
                        })}
                      </p>
                    )}
                  </article>
                ))
              )}

              {sending && (
                <article className="ai-msg is-assistant is-pending" role="status">
                  <div className="ai-msg-head">
                    <span className="ai-msg-role">
                      <Sparkles size={14} aria-hidden="true" />
                      {copy.assistant}
                    </span>
                  </div>
                  <p className="ai-msg-content">
                    <span className="ai-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    {copy.sending}
                  </p>
                </article>
              )}
            </div>

            {error && (
              <div className="ai-banner is-danger ai-chat-error" role="alert">
                <AlertTriangle size={17} aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <form className="ai-composer" onSubmit={handleSubmit}>
              <label htmlFor="ai-composer-input" className="sr-only">
                {copy.composerLabel}
              </label>
              <textarea
                id="ai-composer-input"
                ref={inputRef}
                rows={2}
                value={input}
                maxLength={8000}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={copy.composerPlaceholder}
                disabled={sending || models.length === 0}
              />
              <div className="ai-composer-foot">
                <span className="ai-composer-hint">{copy.enterHint}</span>
                <button
                  type="submit"
                  className="s-btn s-btn--primary s-btn--sm"
                  disabled={sending || !input.trim() || models.length === 0}
                  aria-label={copy.send}
                >
                  <Send size={15} aria-hidden="true" />
                  {copy.send}
                </button>
              </div>
            </form>
          </section>
        </div>
      </section>
    </main>
  );
}
