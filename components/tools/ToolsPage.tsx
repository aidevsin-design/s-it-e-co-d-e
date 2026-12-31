"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  AudioLines,
  Blocks,
  Bot,
  ChevronDown,
  Clock3,
  Eraser,
  FileText,
  Globe,
  Image as ImageIcon,
  LayoutTemplate,
  LockKeyhole,
  Mail,
  Maximize2,
  MessageCircle,
  MessageSquareText,
  MoreHorizontal,
  PenLine,
  PlugZap,
  Plus,
  ScanSearch,
  Search,
  Send,
  Share2,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PROMPT_SUGGESTIONS,
  TOOL_CATEGORIES,
  TOOL_TEMPLATES,
  TOOLS,
  countToolsByCategory,
  filterTools,
  type TemplateIconKey,
  type ToolCategoryId,
  type ToolIconKey,
} from "@/lib/tools/catalog";
import {
  countUserFeaturesBySource,
  USER_FEATURES,
  type UserFeatureSource,
} from "@/lib/tools/user-features";
import {
  MCP_CATEGORIES,
  MCP_CONNECTORS,
  countMcpByCategory,
  filterMcpConnectors,
  getMcpDirectory,
  getPreviewManagedConnectors,
  mcpCategoryLabel,
  type McpCategoryId,
  type McpConnector,
} from "@/lib/tools/connections";

type ToolsView = "tools" | "chat" | "connections";

function connectorInitial(connector: McpConnector): string {
  const source = connector.nameEn.trim() || connector.name.trim();
  return source.charAt(0).toUpperCase() || "M";
}

function connectorTone(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) % 6;
  }
  return Math.abs(hash);
}

function prettyJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

const TOOL_ICONS: Record<ToolIconKey, typeof Sparkles> = {
  bot: Bot,
  image: ImageIcon,
  upscale: Maximize2,
  erase: Eraser,
  audio: AudioLines,
  seo: ScanSearch,
  summary: MessageSquareText,
  automation: Workflow,
};

const CATEGORY_ICONS: Record<ToolCategoryId, typeof Sparkles> = {
  all: Sparkles,
  ai: Bot,
  image: ImageIcon,
  text: PenLine,
  site: Globe,
};

const TEMPLATE_ICONS: Record<TemplateIconKey, typeof Sparkles> = {
  fileText: FileText,
  share: Share2,
  mail: Mail,
  layout: LayoutTemplate,
};

const IMAGE_VISUALS: Record<string, string> = {
  "image-gen": "is-gen",
  "image-upscale": "is-upscale",
  "image-remove-bg": "is-remove",
};

export function ToolsPage() {
  const [view, setView] = useState<ToolsView>("tools");
  const [category, setCategory] = useState<ToolCategoryId>("all");
  const [query, setQuery] = useState("");
  const [mcpCategory, setMcpCategory] = useState<McpCategoryId>("all");
  const [mcpQuery, setMcpQuery] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [whoisTarget, setWhoisTarget] = useState("");
  const [whoisStatus, setWhoisStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [whoisData, setWhoisData] = useState<unknown>(null);
  const [whoisMeta, setWhoisMeta] = useState<{ cached: boolean; fetchedAt: string } | null>(null);
  const [whoisError, setWhoisError] = useState<string | null>(null);

  const counts = useMemo(() => countToolsByCategory(TOOLS), []);
  const filteredTools = useMemo(
    () => filterTools(TOOLS, { category, query }),
    [category, query],
  );
  const featuredTools = useMemo(
    () => TOOLS.filter((tool) => tool.featured),
    [],
  );
  const previewManagedConnectors = useMemo(() => getPreviewManagedConnectors(), []);
  const mcpDirectory = useMemo(() => getMcpDirectory(), []);
  const mcpCounts = useMemo(() => countMcpByCategory(mcpDirectory), [mcpDirectory]);
  const filteredMcp = useMemo(
    () => filterMcpConnectors(mcpDirectory, { category: mcpCategory, query: mcpQuery }),
    [mcpDirectory, mcpCategory, mcpQuery],
  );
  const whoisText = whoisData === null ? "" : prettyJson(whoisData);
  const whoisDisplay =
    whoisText.length > 12000 ? `${whoisText.slice(0, 12000)}\n\n... (خروجی بریده شد)` : whoisText;

  function placeholderImage(seed: string): string {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    const hue = Math.abs(h) % 360;
    const hue2 = (hue + 80) % 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225" viewBox="0 0 400 225"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 80% 60%)"/><stop offset="1" stop-color="hsl(${hue2} 80% 45%)"/></linearGradient></defs><rect width="400" height="225" fill="url(#g)"/><circle cx="${150 + Math.abs(h % 100)}" cy="${80 + Math.abs(h % 120)}" r="40" fill="rgba(255,255,255,0.35)"/><circle cx="${280 + Math.abs(h % 80)}" cy="${150 + Math.abs(h % 60)}" r="26" fill="rgba(255,255,255,0.25)"/></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  const activeCategory =
    TOOL_CATEGORIES.find((item) => item.id === category) ?? TOOL_CATEGORIES[0];

  function focusWorkspace() {
    setTimeout(() => {
      document
        .getElementById("tools-workspace")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function openChatWithPrompt(prompt: string, message: string) {
    setDraft(prompt);
    setNotice(message);
    setView("chat");
    focusWorkspace();
  }

  function startNewChat() {
    setDraft("");
    setNotice("گفتگوی جدید آماده است؛ اتصال دستیار هوشمند به‌زودی فعال می‌شود.");
    setView("chat");
    focusWorkspace();
  }

  function selectCategory(id: ToolCategoryId) {
    setCategory(id);
    setView("tools");
    focusWorkspace();
  }

  function openConnections() {
    setMoreOpen(false);
    setView("connections");
    focusWorkspace();
  }

  function resetFilters() {
    setCategory("all");
    setQuery("");
  }

  function resetMcpFilters() {
    setMcpCategory("all");
    setMcpQuery("");
  }

  function previewMcpAction(connector: McpConnector, action: "manage" | "add") {
    setNotice(
      action === "manage"
        ? `«${connector.name}» فقط پیش‌نمایش رابط است؛ هیچ اتصال واقعی برای مدیریت وجود ندارد.`
        : `افزودن «${connector.name}» هنوز پیاده‌سازی نشده است؛ این کتابخانه نمایشی MCP است و هیچ اتصالی ایجاد نمی‌شود.`,
    );
  }

  function scrollToSection(id: string) {
    setMoreOpen(false);
    setView("tools");
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function handleComposerSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("دستیار هوشمند هنوز به مدل هوش مصنوعی متصل نیست؛ این بخش فقط پیش‌نمایش رابط است.");
  }

  async function runWhois(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = whoisTarget.trim();
    if (!target) {
      setWhoisStatus("error");
      setWhoisError("لطفاً یک دامنه یا IP وارد کنید.");
      return;
    }

    setWhoisStatus("loading");
    setWhoisError(null);
    setWhoisData(null);
    setWhoisMeta(null);

    try {
      const response = await fetch(
        `/api/integrations/myip-ms/whois?target=${encodeURIComponent(target)}`,
        { cache: "no-store" },
      );
      const payload = (await response.json()) as {
        ok?: boolean;
        data?: unknown;
        cached?: boolean;
        fetchedAt?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setWhoisStatus("error");
        setWhoisError(payload.error ?? "دریافت Whois ممکن نشد.");
        return;
      }

      setWhoisData(payload.data ?? null);
      setWhoisMeta({
        cached: Boolean(payload.cached),
        fetchedAt: payload.fetchedAt ?? new Date().toISOString(),
      });
      setWhoisStatus("success");
    } catch {
      setWhoisStatus("error");
      setWhoisError("اتصال به سرویس Whois برقرار نشد.");
    }
  }

  function handleUserFeatureClick(feature: typeof USER_FEATURES[number]) {
    setNotice(
      `«${feature.title}» یک ویژگی ارسالشده از طرف کاربر است؛ کدرا هنوز آن را پیاده‌سازی نکرده است و هیچ اتصال یا درخواست شبکه‌ای انجام نمی‌شود.`,
    );
  }

  return (
    <main className="tl-page" id="main-content">
      <section className="tl-top">
        <div className="s-container tl-top-inner">
          <div>
            <p className="tl-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              ابزارهای کُدرا
            </p>
            <h1 className="tl-title">ابزارها، همه در یک جا</h1>
            <p className="tl-sub">
              فضای کاری یکپارچه برای گفتگو، تولید محتوا و ابزارهای کاربردی؛ با شفافیت کامل درباره
              وضعیت واقعی هر ابزار.
            </p>
          </div>
          <div className="tl-preview-pill">
            <Clock3 size={15} aria-hidden="true" />
            <span>پیش‌نمایش رابط — مدل هوش مصنوعی هنوز متصل نیست</span>
          </div>
        </div>
      </section>

      <section
        className="s-container tl-workspace"
        id="tools-workspace"
        aria-label="فضای کاری ابزارها"
      >
        <aside className="tl-sidebar" aria-label="ناوبری ابزارها">
          <div className="tl-brand">
            <span className="tl-brand-logo" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <div>
              <strong>ابزارها</strong>
              <span>کُدرا</span>
            </div>
          </div>

          <div className="tl-switch" role="group" aria-label="انتخاب بخش">
            <button
              type="button"
              className={cn("tl-switch-btn", view === "tools" && "is-active")}
              aria-pressed={view === "tools"}
              onClick={() => setView("tools")}
            >
              <LayoutTemplate size={15} aria-hidden="true" />
              ابزارها
            </button>
            <button
              type="button"
              className={cn("tl-switch-btn", view === "chat" && "is-active")}
              aria-pressed={view === "chat"}
              onClick={() => {
                setView("chat");
                focusWorkspace();
              }}
            >
              <MessageCircle size={15} aria-hidden="true" />
              گفتگو
            </button>
          </div>

          <button type="button" className="tl-new-chat" onClick={startNewChat}>
            <Plus size={16} aria-hidden="true" />
            گفتگوی جدید
          </button>

          <nav className="tl-nav" aria-label="دسته‌بندی ابزارها">
            <p className="tl-nav-label">دسته‌بندی‌ها</p>
            {TOOL_CATEGORIES.map((item) => {
              const Icon = CATEGORY_ICONS[item.id];
              const active = view === "tools" && category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn("tl-nav-item", active && "is-active")}
                  aria-pressed={active}
                  onClick={() => selectCategory(item.id)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                  <span className="tl-nav-count">{counts[item.id]}</span>
                </button>
              );
            })}
          </nav>

          <nav className="tl-nav tl-nav-group" aria-label="اتصال‌ها و MCP">
            <p className="tl-nav-label">اتصال‌ها</p>
            <button
              type="button"
              className={cn("tl-nav-item", view === "connections" && "is-active")}
              aria-pressed={view === "connections"}
              onClick={openConnections}
            >
              <Blocks size={16} aria-hidden="true" />
              <span>اتصال‌ها و MCP</span>
              <span className="tl-nav-count">{MCP_CONNECTORS.length}</span>
            </button>
          </nav>

          <div className="tl-side-more">
            <button
              type="button"
              className={cn("tl-more-btn", moreOpen && "is-open")}
              aria-expanded={moreOpen}
              aria-controls="tools-sidebar-more"
              onClick={() => setMoreOpen((open) => !open)}
            >
              <MoreHorizontal size={16} aria-hidden="true" />
              <span>بیشتر</span>
              <ChevronDown size={14} aria-hidden="true" className="tl-more-chevron" />
            </button>
            {moreOpen ? (
              <div id="tools-sidebar-more" className="tl-more-panel">
                <button type="button" onClick={openConnections}>
                  اتصال‌ها و MCP
                </button>
                <button type="button" onClick={() => scrollToSection("tools-templates")}>
                  قالب‌های آماده
                </button>
                <button type="button" onClick={() => scrollToSection("tools-whois")}>
                  Whois
                </button>
                <button type="button" onClick={() => scrollToSection("tools-user-features")}>
                  ویژگی‌های ارسال‌شده
                </button>
                <button type="button" onClick={() => scrollToSection("tools-catalog")}>
                  کاتالوگ ابزارها
                </button>
                <button type="button" onClick={() => scrollToSection("tools-honesty")}>
                  درباره این پیش‌نمایش
                </button>
                <Link href="/products?cat=api" onClick={() => setMoreOpen(false)}>
                  محصولات هوش مصنوعی
                </Link>
                <Link href="/products" onClick={() => setMoreOpen(false)}>
                  همه محصولات کُدرا
                </Link>
              </div>
            ) : null}
          </div>

          <p className="tl-side-honesty">
            <LockKeyhole size={14} aria-hidden="true" />
            <span>
              ابزارها و اتصال‌های «به‌زودی» هنوز سرور، مدل یا اتصال واقعی ندارند و فقط پیش‌نمایش
              رابط هستند.
            </span>
          </p>
        </aside>

        <div className="tl-panel">
          {notice ? (
            <div className="tl-notice" role="status" aria-live="polite">
              <Clock3 size={16} aria-hidden="true" />
              <p>{notice}</p>
              <button
                type="button"
                className="tl-notice-close"
                aria-label="بستن پیام"
                onClick={() => setNotice(null)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {view === "chat" ? (
            <div className="tl-chat" id="tools-chat" role="region" aria-label="گفتگوی پیش‌نمایش">
              <div className="tl-chat-messages" id="tools-message-container">
                <span className="tl-chat-avatar" aria-hidden="true">
                  <Sparkles size={24} />
                </span>
                <h2 className="tl-chat-title">سلام 👋</h2>
                <p className="tl-chat-lead">امروز چطور می‌تونم کمکت کنم؟</p>
                <p className="tl-chat-sub">
                  دستیار هوشمند کُدرا هنوز فعال نشده است؛ این بخش پیش‌نمایش رابط گفتگو و
                  پیشنهادهای شروع است.
                </p>

                <div className="tl-suggestions" aria-label="پیشنهادهای شروع گفتگو">
                  {PROMPT_SUGGESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="tl-suggestion"
                      onClick={() => {
                        setDraft(prompt);
                        setNotice(
                          "این پیشنهاد در کادر پیام قرار گرفت؛ ارسال به دستیار هنوز فعال نیست.",
                        );
                      }}
                    >
                      <Plus size={14} aria-hidden="true" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <form className="tl-composer" onSubmit={handleComposerSubmit}>
                <label htmlFor="tools-composer-input" className="sr-only">
                  پیام به دستیار کُدرا
                </label>
                <textarea
                  id="tools-composer-input"
                  rows={2}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="پیامی بنویس یا یکی از پیشنهادها را انتخاب کن..."
                />
                <div className="tl-composer-foot">
                  <span className="tl-composer-hint">
                    <Clock3 size={14} aria-hidden="true" />
                    ارسال به مدل هنوز فعال نیست
                  </span>
                  <button
                    type="submit"
                    className="tl-send"
                    aria-label="ارسال پیام (به‌زودی)"
                    title="ارسال به‌زودی فعال می‌شود"
                  >
                    <Send size={16} aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>
          ) : view === "connections" ? (
            <div
              className="tl-connections"
              id="tools-connections"
              role="region"
              aria-label="اتصال‌ها و MCP"
            >
              <div className="tl-panel-head">
                <div>
                  <p className="tl-panel-eyebrow">کتابخانه اتصال‌ها</p>
                  <h2 className="tl-panel-title">اتصال‌ها و MCP</h2>
                  <p className="tl-panel-desc">
                    سرویس‌های خارجی و سرورهای MCP که در آینده می‌توانند به ابزارهای کُدرا وصل شوند؛
                    در حال حاضر فقط کتابخانه نمایشی هستند.
                  </p>
                </div>
                <span className="tl-section-badge">پیش‌نمایش — بدون اتصال واقعی</span>
              </div>

              <div className="tl-honesty tl-mcp-banner">
                <LockKeyhole size={18} aria-hidden="true" />
                <div>
                  <strong>هیچ اتصال واقعی برقرار نیست</strong>
                  <p>
                    این بخش فقط ساختار اتصال‌ها و MCPها را نمایش می‌دهد. هیچ حساب خارجی، OAuth،
                    کلید API یا مجوزی ذخیره یا ارسال نمی‌شود؛ دکمه‌های «مدیریت» و «افزودن» فقط
                    پیام شفاف نشان می‌دهند.
                  </p>
                </div>
              </div>

              <section className="tl-section" aria-labelledby="mcp-managed-heading">
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="mcp-managed-heading">
                      <PlugZap size={17} aria-hidden="true" />
                      پیش‌نمایش اتصال‌های مدیریت‌شده
                    </h2>
                    <p className="tl-section-sub">
                      سه سرویس پرکاربرد در نمای مرجع؛ هیچ‌کدام در کُدرا واقعاً متصل نیستند و فقط
                      نمونه رابط‌اند.
                    </p>
                  </div>
                  <span className="tl-count">{previewManagedConnectors.length} مورد پیش‌نمایش</span>
                </div>

                <div className="tl-mcp-managed-grid">
                  {previewManagedConnectors.map((connector) => (
                    <article key={connector.id} className="tl-mcp-managed-card">
                      <div className="tl-mcp-card-head">
                        <span
                          className={cn(
                            "tl-mcp-mark",
                            `tone-${connectorTone(connector.id)}`,
                          )}
                          aria-hidden="true"
                        >
                          {connectorInitial(connector)}
                        </span>
                        <div className="tl-mcp-title-wrap">
                          <div className="tl-mcp-name-row">
                            <h3>{connector.name}</h3>
                            <span className="tl-tag is-soon">پیش‌نمایش</span>
                          </div>
                          <span className="tl-mcp-en" dir="ltr">
                            {connector.nameEn}
                          </span>
                        </div>
                      </div>
                      <p className="tl-mcp-desc">{connector.description}</p>
                      <p className="tl-mcp-note">پیش‌نمایش رابط — اتصال واقعی برقرار نیست.</p>
                      <button
                        type="button"
                        className="tl-mcp-manage-btn"
                        onClick={() => previewMcpAction(connector, "manage")}
                      >
                        مدیریت (به‌زودی)
                      </button>
                    </article>
                  ))}
                </div>
              </section>

              <section
                className="tl-section"
                id="mcp-directory"
                aria-labelledby="mcp-directory-heading"
              >
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="mcp-directory-heading">
                      <Blocks size={17} aria-hidden="true" />
                      همه MCPها
                    </h2>
                    <p className="tl-section-sub">
                      فهرست {mcpDirectory.length} سرویس و سرور MCP؛ همه فعلاً «به‌زودی» هستند و
                      فعال‌سازی هر مورد نیازمند پیاده‌سازی واقعی احراز هویت و API است.
                    </p>
                  </div>
                  <div className="tl-search">
                    <Search size={17} aria-hidden="true" />
                    <input
                      type="search"
                      value={mcpQuery}
                      onChange={(event) => setMcpQuery(event.target.value)}
                      placeholder="جستجوی MCP..."
                      aria-label="جستجوی MCP"
                    />
                    {mcpQuery ? (
                      <button
                        type="button"
                        className="tl-search-clear"
                        aria-label="پاک کردن جستجوی MCP"
                        onClick={() => setMcpQuery("")}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="tl-mcp-chips" role="group" aria-label="دسته‌بندی MCPها">
                  {MCP_CATEGORIES.map((item) => {
                    const active = mcpCategory === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={cn("tl-mcp-chip", active && "is-active")}
                        aria-pressed={active}
                        onClick={() => setMcpCategory(item.id)}
                      >
                        {item.label}
                        <span>{mcpCounts[item.id]}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="tl-mcp-list-head">
                  <span>
                    {filteredMcp.length} از {mcpDirectory.length} سرور MCP
                  </span>
                  {mcpCategory !== "all" || mcpQuery.trim() ? (
                    <button type="button" className="tl-mcp-clear" onClick={resetMcpFilters}>
                      پاک کردن فیلترها
                    </button>
                  ) : null}
                </div>

                {filteredMcp.length === 0 ? (
                  <div className="tl-empty">
                    <Search size={22} aria-hidden="true" />
                    <p>سرور MCPی با این فیلتر یا عبارت پیدا نشد.</p>
                    <button type="button" onClick={resetMcpFilters}>
                      پاک کردن فیلترها
                    </button>
                  </div>
                ) : (
                  <div className="tl-mcp-grid">
                    {filteredMcp.map((connector) => (
                      <article key={connector.id} className="tl-mcp-card">
                        <div className="tl-mcp-card-head">
                          <span
                            className={cn(
                              "tl-mcp-mark",
                              `tone-${connectorTone(connector.id)}`,
                            )}
                            aria-hidden="true"
                          >
                            {connectorInitial(connector)}
                          </span>
                          <div className="tl-mcp-title-wrap">
                            <div className="tl-mcp-name-row">
                              <h3>{connector.name}</h3>
                              {connector.popular ? (
                                <span className="tl-mcp-popular">پیشنهاد محبوب</span>
                              ) : null}
                            </div>
                            <span className="tl-mcp-en" dir="ltr">
                              {connector.nameEn}
                            </span>
                          </div>
                        </div>
                        <p className="tl-mcp-desc">{connector.description}</p>
                        <div className="tl-mcp-card-foot">
                          <span className="tl-mcp-cat">{mcpCategoryLabel(connector.category)}</span>
                          <span className="tl-tag is-soon">به‌زودی</span>
                          <button
                            type="button"
                            className="tl-mcp-add-btn"
                            aria-label={`افزودن ${connector.name} (به‌زودی)`}
                            onClick={() => previewMcpAction(connector, "add")}
                          >
                            <Plus size={14} aria-hidden="true" />
                            افزودن
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <>
              <div className="tl-panel-head">
                <div>
                  <p className="tl-panel-eyebrow">کتابخانه ابزارها</p>
                  <h2 className="tl-panel-title">{activeCategory.label}</h2>
                  <p className="tl-panel-desc">{activeCategory.description}</p>
                </div>
                <div className="tl-search">
                  <Search size={17} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="جستجوی ابزار..."
                    aria-label="جستجوی ابزار"
                  />
                  {query ? (
                    <button
                      type="button"
                      className="tl-search-clear"
                      aria-label="پاک کردن جستجو"
                      onClick={() => setQuery("")}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              <section className="tl-welcome" aria-labelledby="tools-welcome-heading">
                <div className="tl-welcome-head">
                  <span className="tl-chat-avatar" aria-hidden="true">
                    <Sparkles size={20} />
                  </span>
                  <div>
                    <h2 className="tl-welcome-title" id="tools-welcome-heading">
                      سلام 👋 امروز چطور می‌تونم کمکت کنم؟
                    </h2>
                    <p className="tl-welcome-sub">
                      یک پیشنهاد را انتخاب کن تا در کادر گفتگو قرار بگیرد؛ دستیار هوشمند هنوز به
                      مدل واقعی متصل نیست و پاسخی تولید نمی‌شود.
                    </p>
                  </div>
                </div>
                <div className="tl-suggestions" aria-label="پیشنهادهای شروع گفتگو">
                  {PROMPT_SUGGESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="tl-suggestion"
                      onClick={() =>
                        openChatWithPrompt(
                          prompt,
                          "این پیشنهاد در کادر پیام قرار گرفت؛ ارسال به دستیار هنوز فعال نیست.",
                        )
                      }
                    >
                      <Plus size={14} aria-hidden="true" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </section>

              <section className="tl-section" aria-labelledby="tools-image-heading">
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="tools-image-heading">
                      <ImageIcon size={17} aria-hidden="true" />
                      ابزارهای تصویری
                    </h2>
                    <p className="tl-section-sub">
                      مدل‌های پیشنهادی برای تولید و ویرایش تصویر؛ هنوز به سرویس واقعی متصل نیستند.
                    </p>
                  </div>
                  <span className="tl-section-badge">به‌زودی</span>
                </div>

                <div className="tl-image-grid">
                  {featuredTools.map((tool) => {
                    const Icon = TOOL_ICONS[tool.icon];
                    const visualClass = IMAGE_VISUALS[tool.id] ?? "is-gen";
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        className="tl-image-card"
                        onClick={() =>
                          setNotice(
                            `«${tool.title}» هنوز فعال نیست؛ به‌زودی می‌توانی از این بخش استفاده کنی.`,
                          )
                        }
                      >
                        <span className={cn("tl-image-visual", visualClass)} aria-hidden="true">
                          <span className="tl-image-chip">
                            {tool.id === "image-upscale"
                              ? "۲× تا ۴×"
                              : tool.id === "image-remove-bg"
                                ? "PNG شفاف"
                                : (tool.modelLabel ?? "به‌زودی")}
                          </span>
                          <span className="tl-image-icon">
                            <Icon size={22} />
                          </span>
                        </span>
                        <span className="tl-image-body">
                          <strong>{tool.title}</strong>
                          <span className="tl-image-desc">{tool.description}</span>
                          <span className="tl-image-action">
                            به‌زودی
                            <ArrowLeft size={14} className="s-flip-rtl" aria-hidden="true" />
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="tl-section" id="tools-templates" aria-labelledby="tools-templates-heading">
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="tools-templates-heading">
                      <LayoutTemplate size={17} aria-hidden="true" />
                      قالب‌های آماده
                    </h2>
                    <p className="tl-section-sub">
                      یک قالب را انتخاب کن تا متن شروع در گفتگوی پیش‌نمایش قرار بگیرد.
                    </p>
                  </div>
                </div>

                <div className="tl-template-grid">
                  {TOOL_TEMPLATES.map((template) => {
                    const Icon = TEMPLATE_ICONS[template.icon];
                    return (
                      <button
                        key={template.id}
                        type="button"
                        className="tl-template"
                        onClick={() =>
                          openChatWithPrompt(
                            template.prompt,
                            `قالب «${template.title}» در کادر پیام قرار گرفت؛ ارسال به‌زودی فعال می‌شود.`,
                          )
                        }
                      >
                        <span className="tl-template-top">
                          <span className="tl-template-icon" aria-hidden="true">
                            <Icon size={17} />
                          </span>
                          <span className="tl-template-tag">{template.tag}</span>
                        </span>
                        <strong>{template.title}</strong>
                        <span className="tl-template-desc">{template.description}</span>
                        <span className="tl-template-action">
                          استفاده از قالب
                          <ArrowLeft size={13} className="s-flip-rtl" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="tl-section" id="tools-whois" aria-labelledby="tools-whois-heading">
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="tools-whois-heading">
                      <ScanSearch size={17} aria-hidden="true" />
                      Whois و اطلاعات دامنه
                    </h2>
                    <p className="tl-section-sub">
                      با یک دامنه یا IP، خروجی WHOIS را از myip.ms سمت سرور دریافت کنید. کلید API و
                      امضا در مرورگر ارسال یا ذخیره نمی‌شوند.
                    </p>
                  </div>
                  <span className="tl-section-badge">امضا و توکن سمت سرور</span>
                </div>

                <form className="tl-whois-form" onSubmit={runWhois}>
                  <label htmlFor="whois-target" className="sr-only">
                    دامنه یا IP
                  </label>
                  <input
                    id="whois-target"
                    className="tl-whois-input"
                    value={whoisTarget}
                    onChange={(event) => setWhoisTarget(event.target.value)}
                    placeholder="example.com یا 8.8.8.8"
                    dir="ltr"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={whoisStatus === "loading"}
                  />
                  <button
                    type="submit"
                    className="tl-whois-submit"
                    disabled={whoisStatus === "loading"}
                  >
                    {whoisStatus === "loading" ? "در حال دریافت..." : "دریافت Whois"}
                  </button>
                </form>

                {whoisStatus === "error" ? (
                  <div className="tl-honesty tl-whois-error" role="alert">
                    <LockKeyhole size={18} aria-hidden="true" />
                    <p>{whoisError}</p>
                  </div>
                ) : null}

                {whoisStatus === "success" && whoisData !== null ? (
                  <div className="tl-whois-result">
                    <div className="tl-whois-result-head">
                      <span>خروجی Whois</span>
                      {whoisMeta?.cached ? (
                        <span className="tl-tag is-ready">از کش</span>
                      ) : (
                        <span className="tl-tag is-ready">تازه</span>
                      )}
                    </div>
                    <pre className="tl-whois-pre" dir="ltr">
                      {whoisDisplay}
                    </pre>
                    <p className="tl-whois-foot">
                      {whoisMeta?.cached
                        ? `نتیجه برای یک دقیقه کش شده بود (زمان دریافت: ${new Date(whoisMeta.fetchedAt).toLocaleString("fa-IR")}).`
                        : "دریافت از myip.ms؛ محدودیت نرخ و کش روی سرور اعمال می‌شود."}
                    </p>
                  </div>
                ) : null}
              </section>

              <section className="tl-section" id="tools-catalog" aria-labelledby="tools-catalog-heading">
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="tools-catalog-heading">
                      {category === "all" && !query.trim()
                        ? "همه ابزارها"
                        : `نتیجه فیلتر (${activeCategory.label})`}
                    </h2>
                    <p className="tl-section-sub">
                      ابزارهای «آماده» به صفحه محصول واقعی وصل‌اند؛ بقیه فقط پیش‌نمایش هستند.
                    </p>
                  </div>
                  <span className="tl-count">{filteredTools.length} ابزار</span>
                </div>

                <div className="tl-grid">
                  {filteredTools.length === 0 ? (
                    <div className="tl-empty">
                      <Search size={22} aria-hidden="true" />
                      <p>ابزاری با این فیلتر یا عبارت پیدا نشد.</p>
                      <button type="button" onClick={resetFilters}>
                        پاک کردن فیلترها
                      </button>
                    </div>
                  ) : (
                    filteredTools.map((tool) => {
                      const Icon = TOOL_ICONS[tool.icon];
                      const inner = (
                        <>
                          <span className="tl-card-top">
                            <span className="tl-card-icon" aria-hidden="true">
                              <Icon size={19} />
                            </span>
                            <span
                              className={cn(
                                "tl-tag",
                                tool.status === "ready" ? "is-ready" : "is-soon",
                              )}
                            >
                              {tool.status === "ready" ? "آماده" : "به‌زودی"}
                            </span>
                          </span>
                          <strong className="tl-card-title">{tool.title}</strong>
                          <span className="tl-card-desc">{tool.description}</span>
                          <span className="tl-card-action">
                            {tool.ctaLabel ??
                              (tool.status === "ready" ? "مشاهده محصول" : "به‌زودی")}
                            <ArrowLeft size={14} className="s-flip-rtl" aria-hidden="true" />
                          </span>
                        </>
                      );

                      return tool.status === "ready" && tool.href ? (
                        <Link key={tool.id} href={tool.href} className="tl-card">
                          {inner}
                        </Link>
                      ) : (
                        <button
                          key={tool.id}
                          type="button"
                          className="tl-card is-soon"
                          onClick={() =>
                            setNotice(
                              `«${tool.title}» هنوز فعال نیست؛ این کارت فقط پیش‌نمایش رابط است.`,
                            )
                          }
                        >
                          {inner}
                        </button>
                      );
                    })
                  )}
                </div>
              </section>

              <section className="tl-section" id="tools-user-features" aria-labelledby="tools-user-features-heading">
                <div className="tl-section-head">
                  <div>
                    <h2 className="tl-section-title" id="tools-user-features-heading">
                      <PlugZap size={17} aria-hidden="true" />
                      ویژگی‌های ارسال‌شده توسط کاربر
                    </h2>
                    <p className="tl-section-sub">
                      ویژگی‌ها و entegrationen ارسال‌شده توسط شما؛ کدرا هنوز آن‌ها را
                      پیاده‌سازی نکرده است و هیچ کدام محصول یا ابزار واقعی کدرا نیستند. همه
                      به صورت پیش‌نویس «به‌زودی» هستند و هیچ درخواست شبکه‌ای ارسال نمی‌شود.
                    </p>
                  </div>
                  <span className="tl-count">
                    {USER_FEATURES.length} ویژگی ارسال‌شده
                  </span>
                </div>

                <div className="tl-honesty tl-mcp-banner">
                  <LockKeyhole size={18} aria-hidden="true" />
                  <div>
                    <strong>پیش‌نمایش کاربر — بدون اجرا</strong>
                    <p>
                      فهرست زیر ویژگی‌هایی است که شما ارسال کردید (شامل مهارت‌های کلود کد و
                      ادغام‌های Auth0). کدرا هیچ کدام را پیاده‌سازی نکرده است، هیچ کلید API
                      یا توکنی ذخیره نمی‌کند و کلیک بر روی هر کارت فقط پیام شفاف نشان می‌دهد.
                    </p>
                  </div>
                </div>

                <div className="tl-grid">
                  {USER_FEATURES.map((feature) => {
                    const sourceLabel =
                      feature.source === "auth0" ? "Auth0" : "کلود کد";
                    const img = placeholderImage(feature.id);
                    return (
                      <button
                        key={feature.id}
                        type="button"
                        className="tl-card is-soon"
                        onClick={() => handleUserFeatureClick(feature)}
                      >
                        <span className="tl-card-thumb" aria-hidden="true">
                          <img src={img} alt="" loading="lazy" />
                        </span>
                        <span className="tl-card-top">
                          <span className="tl-card-icon" aria-hidden="true">
                            <PlugZap size={19} />
                          </span>
                          <span className="tl-tag is-soon">به‌زودی</span>
                        </span>
                        <strong className="tl-card-title">{feature.title}</strong>
                        <span className="tl-card-desc">{feature.description}</span>
                        <span className="tl-card-action">
                          {sourceLabel}
                          <ArrowLeft size={14} className="s-flip-rtl" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="tl-honesty" id="tools-honesty" aria-label="درباره این پیش‌نمایش">
                <LockKeyhole size={18} aria-hidden="true" />
                <div>
                  <strong>درباره این پیش‌نمایش</strong>
                  <p>
                    این صفحه یک فضای کاری نمایشی است. تولید تصویر، حذف پس‌زمینه، بزرگ‌نمایی
                    تصویر، دستیار هوشمند، خلاصه‌ساز متن و کتابخانه اتصال‌ها/MCP هنوز به مدل،
                    سرور یا سرویس خارجی واقعی متصل نیستند و هیچ خروجی یا اتصال ساختگی انجام
                    نمی‌شود. ابزار Whois سمت سرور با کلید myip.ms کار می‌کند؛ اگر پیکربندی نشده باشد
                    خطای صریح نشان می‌دهد و هیچ خروجی ساختگی برنمی‌گرداند. ابزارهای دارای برچسب
                    «آماده» فقط به صفحه محصول یا یک صفحه ابزار واقعی کُدرا لینک می‌شوند.
                  </p>
                </div>
              </section>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
