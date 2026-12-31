/**
 * Pure data + filtering helpers for the public /tools workspace.
 *
 * Honesty rules encoded here:
 * - Only tools backed by a real page or live server route carry `href` and `status: "ready"`.
 * - Everything else is `status: "soon"` and never links anywhere pretending to work.
 * - The AI assistant and text summarizer are served by the live /api/ai/chat route via /ai;
 *   image tools and MCP connectors remain honest previews until a real backend exists.
 */

export type ToolCategoryId = "all" | "ai" | "image" | "text" | "site";
export type ToolCategory = Exclude<ToolCategoryId, "all">;
export type ToolStatus = "ready" | "soon";
export type ToolIconKey =
  | "bot"
  | "image"
  | "upscale"
  | "erase"
  | "audio"
  | "seo"
  | "summary"
  | "automation";
export type TemplateIconKey = "fileText" | "share" | "mail" | "layout";

export type ToolCatalogItem = {
  id: string;
  title: string;
  description: string;
  category: ToolCategory;
  icon: ToolIconKey;
  status: ToolStatus;
  href?: string;
  ctaLabel?: string;
  modelLabel?: string;
  featured?: boolean;
};

export type ToolTemplate = {
  id: string;
  title: string;
  description: string;
  prompt: string;
  tag: string;
  icon: TemplateIconKey;
};

export const TOOL_CATEGORIES: ReadonlyArray<{
  id: ToolCategoryId;
  label: string;
  description: string;
}> = [
  { id: "all", label: "همه ابزارها", description: "نمای کامل ابزارها و قالب‌ها" },
  { id: "ai", label: "دستیار هوشمند", description: "دستیارها و ابزارهای مبتنی بر مدل" },
  { id: "image", label: "تصویر و طراحی", description: "تولید و ویرایش تصویر" },
  { id: "text", label: "متن و محتوا", description: "نوشتن، خلاصه و صدا" },
  { id: "site", label: "سایت و سئو", description: "تحلیل، اتصال و اتوماسیون" },
];

export const TOOLS: ReadonlyArray<ToolCatalogItem> = [
  {
    id: "image-gen",
    title: "تولید تصویر",
    description: "ساخت تصویر از توضیح متنی برای بنر، تصویر محصول و محتوای شبکه‌های اجتماعی.",
    category: "image",
    icon: "image",
    status: "soon",
    modelLabel: "نوبانانا خودکار",
    featured: true,
  },
  {
    id: "image-upscale",
    title: "بزرگ‌نمایی تصویر",
    description: "افزایش وضوح و بزرگ‌نمایی تصاویر محصول بدون افت کیفیت.",
    category: "image",
    icon: "upscale",
    status: "soon",
    featured: true,
  },
  {
    id: "image-remove-bg",
    title: "حذف پس‌زمینه",
    description: "حذف خودکار پس‌زمینه تصاویر محصول برای نمایش تمیزتر در فروشگاه.",
    category: "image",
    icon: "erase",
    status: "soon",
    featured: true,
  },
  {
    id: "assistant",
    title: "دستیار هوشمند کُدرا",
    description: "پرسش و پاسخ زنده با مدل‌های رایگان هوش مصنوعی برای ایده‌پردازی، انتخاب محصول و راه‌اندازی.",
    category: "ai",
    icon: "bot",
    status: "ready",
    href: "/ai",
    ctaLabel: "گفتگو با دستیار",
  },
  {
    id: "text-summary",
    title: "خلاصه‌ساز متن",
    description: "خلاصه کردن متن‌های طولانی به شکل خوانا با دستیار هوش مصنوعی کُدرا.",
    category: "text",
    icon: "summary",
    status: "ready",
    href: `/ai?prompt=${encodeURIComponent("متن زیر را به‌صورت خلاصه و روان فارسی بازنویسی کن:\n")}`,
    ctaLabel: "خلاصه‌سازی در دستیار",
  },
  {
    id: "tts",
    title: "تبدیل متن به گفتار",
    description: "تبدیل متن فارسی به صدای طبیعی با API آماده کُدرا.",
    category: "text",
    icon: "audio",
    status: "ready",
    href: "/products/tts-api",
  },
  {
    id: "seo",
    title: "تحلیل سئو",
    description: "بررسی رتبه، کلمات کلیدی و فرصت‌های رشد سایت.",
    category: "site",
    icon: "seo",
    status: "ready",
    href: "/products/seo-api",
  },
  {
    id: "automation",
    title: "وب‌هوک و اتوماسیون",
    description: "اتصال سرویس‌ها و خودکارسازی فرایندهای تکراری کسب‌وکار.",
    category: "site",
    icon: "automation",
    status: "ready",
    href: "/products?cat=automation",
  },
  {
    id: "whois",
    title: "Whois و اطلاعات دامنه",
    description:
      "مشاهده اطلاعات registrant، نام سرورها و مشخصات دامنه یا IP از myip.ms؛ اجرا و امضا سمت سرور.",
    category: "site",
    icon: "seo",
    status: "ready",
    href: "/tools#tools-whois",
    ctaLabel: "باز کردن Whois",
  },
];

export const TOOL_TEMPLATES: ReadonlyArray<ToolTemplate> = [
  {
    id: "product-description",
    title: "توضیح محصول",
    description: "توضیح کوتاه و شفاف برای صفحه محصول فروشگاه",
    prompt: "برای محصول زیر یک توضیح کوتاه، شفاف و جذاب برای صفحه فروشگاه بنویس:\n",
    tag: "فروش",
    icon: "fileText",
  },
  {
    id: "social-caption",
    title: "کپشن شبکه اجتماعی",
    description: "پست معرفی محصول برای اینستاگرام و شبکه‌های اجتماعی",
    prompt: "یک کپشن جذاب فارسی با هشتگ برای معرفی محصول زیر بنویس:\n",
    tag: "بازاریابی",
    icon: "share",
  },
  {
    id: "professional-email",
    title: "ایمیل حرفه‌ای",
    description: "پاسخ رسمی و محترمانه به مشتری یا همکار",
    prompt: "یک ایمیل حرفه‌ای و محترمانه برای موقعیت زیر بنویس:\n",
    tag: "ارتباطات",
    icon: "mail",
  },
  {
    id: "banner-idea",
    title: "ایده بنر تبلیغاتی",
    description: "ایده بصری و متن پیشنهادی روی بنر کمپین",
    prompt: "برای کمپین زیر سه ایده بنر تبلیغاتی همراه با متن پیشنهادی بده:\n",
    tag: "طراحی",
    icon: "layout",
  },
];

export const PROMPT_SUGGESTIONS: ReadonlyArray<string> = [
  "یک مفهوم پیچیده را ساده توضیح بده",
  "برای فروشگاهم چه ابزاری پیشنهاد می‌دهی؟",
  "یک متن تبلیغاتی جذاب برای محصولم بنویس",
  "چطور سئوی سایت را بهتر کنم؟",
];

/** Normalizes Persian/Arabic input for forgiving search matching. */
export function normalizeToolsQuery(input: string): string {
  return input
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200e\u200f]/g, " ")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export type ToolFilters = {
  category?: ToolCategoryId;
  query?: string;
};

export function filterTools(
  tools: ReadonlyArray<ToolCatalogItem>,
  filters: ToolFilters = {},
): ToolCatalogItem[] {
  const category = filters.category ?? "all";
  const query = normalizeToolsQuery(filters.query ?? "");

  return tools.filter((tool) => {
    if (category !== "all" && tool.category !== category) return false;
    if (!query) return true;

    const haystack = normalizeToolsQuery(
      [
        tool.title,
        tool.description,
        tool.modelLabel ?? "",
        tool.status === "ready" ? "آماده" : "به‌زودی",
      ].join(" "),
    );
    return haystack.includes(query);
  });
}

export function countToolsByCategory(
  tools: ReadonlyArray<ToolCatalogItem>,
): Record<ToolCategoryId, number> {
  const counts: Record<ToolCategoryId, number> = {
    all: tools.length,
    ai: 0,
    image: 0,
    text: 0,
    site: 0,
  };
  for (const tool of tools) {
    counts[tool.category] += 1;
  }
  return counts;
}
