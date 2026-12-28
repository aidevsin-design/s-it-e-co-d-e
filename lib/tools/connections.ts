/**
 * Pure data + filtering helpers for the /tools connections & MCP library.
 *
 * Honesty rules encoded here:
 * - None of these connectors are actually connected to Kodra. There is no
 *   OAuth flow, API key storage, token handling, or MCP client in the app.
 * - `previewManaged` only selects the three sample cards shown in the
 *   "sample managed connections" strip; it never means "added" or "connected".
 * - Every connector is presented as a "به‌زودی" preview. Adding or managing
 *   one only shows an honest UI notice and performs no network request.
 */

import { normalizeToolsQuery } from "./catalog";

export type McpCategoryId =
  | "all"
  | "productivity"
  | "developer"
  | "commerce"
  | "data"
  | "content";
export type McpCategory = Exclude<McpCategoryId, "all">;

export type McpConnector = {
  id: string;
  /** Persian display name, kept from the reference list. */
  name: string;
  /** Original English service name for recognition and search. */
  nameEn: string;
  description: string;
  category: McpCategory;
  /** UI-only sample strip entry; never a real connection. */
  previewManaged?: boolean;
  /** Highlighted in the directory as a popular suggestion. */
  popular?: boolean;
};

export const MCP_CATEGORIES: ReadonlyArray<{
  id: McpCategoryId;
  label: string;
  description: string;
}> = [
  { id: "all", label: "همه", description: "نمای کامل سرورهای MCP" },
  { id: "productivity", label: "بهره‌وری و تیم", description: "کار تیمی، تقویم، فایل و مدیریت کار" },
  { id: "developer", label: "توسعه و زیرساخت", description: "پایش، CI/CD، اسکراپینگ و ابزارهای ساخت" },
  { id: "commerce", label: "فروش و پرداخت", description: "پرداخت، بانکداری و مدیریت مشتریان" },
  { id: "data", label: "داده و تحلیل", description: "تحلیل بازار، سئو، مخاطب و داده وب" },
  { id: "content", label: "محتوا و رسانه", description: "نویسندگی، صدا، تصویر و مدیریت محتوا" },
];

export const MCP_CONNECTORS: ReadonlyArray<McpConnector> = [
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    nameEn: "ElevenLabs",
    description:
      "مدیریت عامل‌های ElevenLabs و تولید گفتار از طریق سرویس میزبانی‌شده. به یک حساب کاربری ElevenLabs نیاز دارد.",
    category: "content",
    previewManaged: true,
  },
  {
    id: "miro",
    name: "میرو",
    nameEn: "Miro",
    description: "پلتفرم تخته سفید مشارکتی آنلاین برای کار تیمی بصری",
    category: "productivity",
    previewManaged: true,
  },
  {
    id: "gmail",
    name: "جیمیل",
    nameEn: "Gmail",
    description: "جستجو، خواندن، برچسب‌گذاری و پیش‌نویس پیام‌های Gmail.",
    category: "productivity",
    previewManaged: true,
  },
  {
    id: "google-drive",
    name: "گوگل درایو",
    nameEn: "Google Drive",
    description: "جستجو، خواندن، ایجاد و کپی فایل‌ها در گوگل درایو.",
    category: "productivity",
    popular: true,
  },
  {
    id: "google-sheets",
    name: "صفحات گوگل",
    nameEn: "Google Sheets",
    description: "خواندن، نوشتن و مدیریت داده‌های صفحه‌گسترده در گوگل شیت.",
    category: "productivity",
    popular: true,
  },
  {
    id: "google-calendar",
    name: "تقویم گوگل",
    nameEn: "Google Calendar",
    description: "رویدادهای تقویم را پیدا کنید، ایجاد کنید، به‌روزرسانی کنید و به آنها پاسخ دهید.",
    category: "productivity",
    popular: true,
  },
  {
    id: "linear",
    name: "خطی",
    nameEn: "Linear",
    description: "مدیریت مسائل خطی، پروژه‌ها و گردش‌های کاری",
    category: "productivity",
    popular: true,
  },
  {
    id: "notion",
    name: "مفهوم",
    nameEn: "Notion",
    description:
      "به صفحات، پایگاه‌های داده و فضاهای کاری Notion دسترسی داشته باشید و آنها را مدیریت کنید.",
    category: "productivity",
    popular: true,
  },
  {
    id: "stripe",
    name: "نوار",
    nameEn: "Stripe",
    description: "مدیریت پرداخت‌ها، اشتراک‌ها و مشتریان در Stripe.",
    category: "commerce",
    popular: true,
  },
  {
    id: "sentry",
    name: "سنتری",
    nameEn: "Sentry",
    description: "مدیریت ردیابی خطا، مشکلات و نظارت بر عملکرد.",
    category: "developer",
    popular: true,
  },
  {
    id: "atlassian",
    name: "اطلسیان",
    nameEn: "Atlassian",
    description: "مدیریت مسائل جیرا، صفحات کانفلوئنس و پروژه‌های اطلسین.",
    category: "productivity",
    popular: true,
  },
  {
    id: "asana",
    name: "آسانا",
    nameEn: "Asana",
    description: "وظایف، پروژه‌ها و حجم کار تیمی را در Asana مدیریت کنید.",
    category: "productivity",
    popular: true,
  },
  {
    id: "21st-dev-magic",
    name: "جادوی 21st.dev",
    nameEn: "21st.dev Magic",
    description:
      "پیدا کردن و تولید اجزای رابط کاربری با 21st.dev Magic. به یک حساب کاربری 21st.dev نیاز دارد.",
    category: "developer",
  },
  {
    id: "agility-cms",
    name: "سیستم مدیریت محتوای چابک",
    nameEn: "Agility CMS",
    description: "مدیریت محتوا، صفحات و مدل‌های سیستم مدیریت محتوای چابک (Agility CMS).",
    category: "content",
  },
  {
    id: "ahrefs",
    name: "اهرفز",
    nameEn: "Ahrefs",
    description: "بک لینک‌ها، کلمات کلیدی و عملکرد سئو را با Ahrefs تجزیه و تحلیل کنید.",
    category: "data",
  },
  {
    id: "airops",
    name: "عملیات هوایی",
    nameEn: "AirOps",
    description: "با AirOps، محتوای مبتنی بر هوش مصنوعی و گردش‌های کاری سئو بسازید.",
    category: "content",
  },
  {
    id: "airtable",
    name: "قابل پخش",
    nameEn: "Airtable",
    description: "مدیریت پایگاه‌ها، جداول و رکوردها در Airtable.",
    category: "productivity",
  },
  {
    id: "airwallex",
    name: "ایروالکس",
    nameEn: "Airwallex",
    description: "با Airwallex پرداخت‌های جهانی ارسال کنید و حساب‌های چند ارزی را مدیریت کنید.",
    category: "commerce",
  },
  {
    id: "alkemi",
    name: "الکمی",
    nameEn: "Alkemi",
    description:
      "تجزیه و تحلیل داده‌های تجاری مرتبط با Alkemi. به یک حساب کاربری Alkemi با منابع داده متصل نیاز دارد.",
    category: "data",
  },
  {
    id: "alpha-vantage",
    name: "آلفا ونتیج",
    nameEn: "Alpha Vantage",
    description: "به داده‌های بازار مالی، قیمت سهام و شاخص‌های اقتصادی دسترسی پیدا کنید.",
    category: "data",
  },
  {
    id: "apify",
    name: "آپیفای",
    nameEn: "Apify",
    description: "اسکریپرهای وب، خزنده‌ها و عامل‌های خودکار را اجرا کنید.",
    category: "developer",
  },
  {
    id: "apiverve",
    name: "APIVerve",
    nameEn: "APIVerve",
    description: "به مجموعه‌ای از APIهای کاربردی و داده دسترسی پیدا کنید.",
    category: "developer",
  },
  {
    id: "attio",
    name: "آتیو",
    nameEn: "Attio",
    description: "مخاطبین، معاملات و گردش‌های کاری CRM را در Attio مدیریت کنید.",
    category: "commerce",
  },
  {
    id: "audiense-insights",
    name: "حس مخاطب",
    nameEn: "Audiense Insights",
    description:
      "با Audiense Insights تحقیقات مخاطبان را بررسی کنید. به یک حساب کاربری Audiense با دسترسی به Insights نیاز دارد.",
    category: "data",
  },
  {
    id: "audioscript",
    name: "آدیواسکریپ",
    nameEn: "Audioscript",
    description: "استخراج و رونویسی محتوای صوتی از وب.",
    category: "content",
  },
  {
    id: "axiom",
    name: "اصل موضوع",
    nameEn: "Axiom",
    description: "پرس‌وجو، تحلیل و نظارت بر داده‌های لاگ و رویدادها در Axiom.",
    category: "developer",
  },
  {
    id: "base44",
    name: "Base44",
    nameEn: "Base44",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "developer",
  },
  {
    id: "basic-memory",
    name: "حافظه پایه",
    nameEn: "Basic Memory",
    description:
      "جستجو و مدیریت دانش ذخیره شده در فضای ابری Basic Memory. نیاز به اشتراک فضای ابری دارد؛ یادداشت‌های محلی باید با فضای ابری همگام‌سازی شوند.",
    category: "productivity",
  },
  {
    id: "better-stack",
    name: "BetterStack",
    nameEn: "Better Stack",
    description: "نظارت بر زمان روشن بودن سیستم، مدیریت حوادث و گزارش‌های پرس‌وجو.",
    category: "developer",
  },
  {
    id: "biorender",
    name: "بایو رندر",
    nameEn: "BioRender",
    description: "ایجاد و مدیریت تصاویر علمی در BioRender",
    category: "content",
  },
  {
    id: "brex",
    name: "برکس",
    nameEn: "Brex",
    description: "کارت‌های شرکتی، هزینه‌ها و مخارج خود را در Brex مدیریت کنید.",
    category: "commerce",
  },
  {
    id: "bright-data",
    name: "داده‌های روشن",
    nameEn: "Bright Data",
    description:
      "جستجو، استخراج و بازیابی داده‌های وب با Bright Data. به یک حساب کاربری Bright Data و اعتبار استفاده از ارائه‌دهنده نیاز دارد.",
    category: "data",
  },
  {
    id: "buildkite",
    name: "بیلدکایت",
    nameEn: "Buildkite",
    description: "مدیریت خطوط لوله CI/CD، ساخت‌ها و عامل‌ها در Buildkite.",
    category: "developer",
  },
  {
    id: "calendly",
    name: "کلندری",
    nameEn: "Calendly",
    description: "مدیریت لینک‌های زمان‌بندی، رویدادها و در دسترس بودن آنها.",
    category: "productivity",
  },
  {
    id: "candid",
    name: "کاندید",
    nameEn: "Candid",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "productivity",
  },
  {
    id: "carbon-voice",
    name: "صدای کربن",
    nameEn: "Carbon Voice",
    description: "تولید و مدیریت محتوای صوتی هوش مصنوعی با CarbonVoice",
    category: "content",
  },
  {
    id: "cb-insights",
    name: "بینش‌های سی‌بی",
    nameEn: "CB Insights",
    description: "به اطلاعات شرکت، بودجه و بازار از CB Insights دسترسی پیدا کنید.",
    category: "data",
  },
];

/** Sample strip shown above the directory; still preview-only, never connected. */
export function getPreviewManagedConnectors(
  connectors: ReadonlyArray<McpConnector> = MCP_CONNECTORS,
): McpConnector[] {
  return connectors.filter((connector) => connector.previewManaged);
}

/** Directory list excludes the sample-managed strip to avoid duplication. */
export function getMcpDirectory(
  connectors: ReadonlyArray<McpConnector> = MCP_CONNECTORS,
): McpConnector[] {
  return connectors.filter((connector) => !connector.previewManaged);
}

export type McpFilters = {
  category?: McpCategoryId;
  query?: string;
};

export function filterMcpConnectors(
  connectors: ReadonlyArray<McpConnector>,
  filters: McpFilters = {},
): McpConnector[] {
  const category = filters.category ?? "all";
  const query = normalizeToolsQuery(filters.query ?? "");

  return connectors.filter((connector) => {
    if (category !== "all" && connector.category !== category) return false;
    if (!query) return true;

    const categoryLabel =
      MCP_CATEGORIES.find((item) => item.id === connector.category)?.label ?? "";
    const haystack = normalizeToolsQuery(
      [connector.name, connector.nameEn, connector.description, categoryLabel, "به‌زودی"].join(
        " ",
      ),
    );
    return haystack.includes(query);
  });
}

export function countMcpByCategory(
  connectors: ReadonlyArray<McpConnector>,
): Record<McpCategoryId, number> {
  const counts: Record<McpCategoryId, number> = {
    all: connectors.length,
    productivity: 0,
    developer: 0,
    commerce: 0,
    data: 0,
    content: 0,
  };
  for (const connector of connectors) {
    counts[connector.category] += 1;
  }
  return counts;
}

export function mcpCategoryLabel(id: McpCategory): string {
  return MCP_CATEGORIES.find((item) => item.id === id)?.label ?? "";
}
