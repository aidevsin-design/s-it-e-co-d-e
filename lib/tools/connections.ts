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
  {
    id: "waystation",
    name: "وی‌استیشن",
    nameEn: "Waystation",
    description: "مدیریت گردش‌های کاری عامل‌های هوش مصنوعی و هماهنگ‌سازی آن‌ها با Waystation.",
    category: "developer",
  },
  {
    id: "webflow",
    name: "وب‌فلو",
    nameEn: "Webflow",
    description: "مدیریت سایت‌ها، مجموعه‌ها و محتوای CMS در Webflow.",
    category: "content",
  },
  {
    id: "windsor-ai",
    name: "ویندزور.ai",
    nameEn: "Windsor.ai",
    description: "یکپارچه‌سازی و انتساب داده‌های بازاریابی با Windsor.ai.",
    category: "data",
  },
  {
    id: "wix",
    name: "ویکس",
    nameEn: "Wix",
    description: "مدیریت سایت‌ها، محتوا و ابزارهای کسب‌وکار در Wix.",
    category: "content",
  },
  {
    id: "wordpress-com",
    name: "وردپرس.کام",
    nameEn: "WordPress.com",
    description: "مدیریت سایت‌ها، نوشته‌ها و برگه‌ها در WordPress.com.",
    category: "content",
  },
  {
    id: "yardi-virtuoso",
    name: "یاردی ویرتووسو",
    nameEn: "Yardi Virtuoso",
    description: "دسترسی به داده‌های املاک و خودکارسازی گردش‌های کاری املاک در Yardi Virtuoso.",
    category: "data",
  },
  {
    id: "zapier",
    name: "زاپیر",
    nameEn: "Zapier",
    description: "اتصال برنامه‌ها و اجرای گردش‌های کاری خودکار با Zapier.",
    category: "productivity",
  },
  {
    id: "zocks",
    name: "زوکس",
    nameEn: "Zocks",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "productivity",
  },
  {
    id: "zoominfo",
    name: "زوم‌اینفو",
    nameEn: "ZoomInfo",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "commerce",
  },
  {
    id: "square",
    name: "اسکوئر",
    nameEn: "Square",
    description: "مدیریت پرداخت‌ها، موجودی و سفارش‌ها با Square.",
    category: "commerce",
  },
  {
    id: "stytch",
    name: "استیچ",
    nameEn: "Stytch",
    description: "مدیریت احراز هویت، نشست‌ها و هویت کاربران با Stytch.",
    category: "developer",
  },
  {
    id: "supabase",
    name: "سوپابیس",
    nameEn: "Supabase",
    description: "مدیریت پایگاه‌های داده Postgres، احراز هویت و ذخیره‌سازی در Supabase.",
    category: "developer",
  },
  {
    id: "supadata",
    name: "سوپادیتا",
    nameEn: "Supadata",
    description:
      "بازیابی رونوشت‌های ویدیو و محتوای وب با Supadata. به یک حساب کاربری Supadata نیاز دارد.",
    category: "content",
  },
  {
    id: "supermetrics",
    name: "سوپرمتریکس",
    nameEn: "Supermetrics",
    description: "آوردن داده‌های بازاریابی به گزارش‌ها و داشبوردها با Supermetrics.",
    category: "data",
  },
  {
    id: "synapse",
    name: "سیناپس",
    nameEn: "Synapse",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "commerce",
  },
  {
    id: "tako",
    name: "تاکو",
    nameEn: "Tako",
    description:
      "یافتن و مصورسازی داده‌های مالی و اقتصادی با Tako. به یک حساب کاربری Tako نیاز دارد.",
    category: "data",
  },
  {
    id: "tango",
    name: "تانگو",
    nameEn: "Tango",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "commerce",
  },
  {
    id: "tavily",
    name: "تاویلی",
    nameEn: "Tavily",
    description: "جستجوی وب و پژوهش مبتنی بر هوش مصنوعی با Tavily.",
    category: "data",
  },
  {
    id: "telnyx",
    name: "تلنی‌اکس",
    nameEn: "Telnyx",
    description: "مدیریت خدمات صدا، پیام‌رسانی و مخابرات با Telnyx.",
    category: "developer",
  },
  {
    id: "thoughtspot",
    name: "تات‌اسپات",
    nameEn: "ThoughtSpot",
    description: "پرس‌وجوی تحلیل‌ها و تولید بینش‌های داده مبتنی بر هوش مصنوعی.",
    category: "data",
  },
  {
    id: "ticket-tailor",
    name: "تیکت تیلور",
    nameEn: "Ticket Tailor",
    description: "فروش بلیت رویداد و مدیریت شرکت‌کنندگان در Ticket Tailor.",
    category: "commerce",
  },
  {
    id: "todoist",
    name: "تودوئیست",
    nameEn: "Todoist",
    description: "مدیریت وظایف، پروژه‌ها و برچسب‌ها در Todoist.",
    category: "productivity",
  },
  {
    id: "udemy-business",
    name: "یودمی بیزینس",
    nameEn: "Udemy Business",
    description: "جستجوی دوره‌ها و پیگیری پیشرفت یادگیری در Udemy Business.",
    category: "content",
  },
  {
    id: "vibe-marketing",
    name: "وایب مارکتینگ",
    nameEn: "Vibe Marketing",
    description: "تولید محتوا و کمپین‌های بازاریابی با هوش مصنوعی.",
    category: "content",
  },
  {
    id: "vibe-prospecting",
    name: "وایب پراسپکتینگ",
    nameEn: "Vibe Prospecting",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "commerce",
  },
  {
    id: "port",
    name: "پورت",
    nameEn: "Port",
    description:
      "مدیریت منابع پورتال توسعه‌دهندگان، سرویس‌ها و کارت‌های امتیاز در Port.",
    category: "developer",
  },
  {
    id: "posthog",
    name: "پست‌هاگ",
    nameEn: "PostHog",
    description: "پرس‌وجوی تحلیل‌های محصول، پرچم‌های ویژگی و آزمایش‌ها.",
    category: "developer",
  },
  {
    id: "postman",
    name: "پستمن",
    nameEn: "Postman",
    description: "مدیریت مجموعه‌های API، محیط‌ها و اجراهای آزمایشی در Postman.",
    category: "developer",
  },
  {
    id: "prisma",
    name: "پریزما",
    nameEn: "Prisma",
    description: "مدیریت پایگاه‌های داده Prisma Postgres و اسکیماها.",
    category: "developer",
  },
  {
    id: "pylon",
    name: "پایلون",
    nameEn: "Pylon",
    description: "مدیریت پشتیبانی مشتریان B2B در Slack و ایمیل با Pylon.",
    category: "commerce",
  },
  {
    id: "quantconnect",
    name: "کوانت‌کانکت",
    nameEn: "QuantConnect",
    description:
      "پژوهش، بک‌تست و استقرار الگوریتم‌های معاملاتی در QuantConnect. به یک حساب کاربری QuantConnect با گره عامل پرداختی نیاز دارد؛ گره رایگان نمی‌تواند متصل شود.",
    category: "data",
  },
  {
    id: "quartr",
    name: "کوارتر",
    nameEn: "Quartr",
    description:
      "دسترسی به تماس‌های درآمدی، رونوشت‌ها و مطالب سرمایه‌گذاران از Quartr.",
    category: "data",
  },
  {
    id: "ramp",
    name: "رمپ",
    nameEn: "Ramp",
    description: "مدیریت کارت‌های شرکتی، هزینه‌ها و بازپرداخت‌ها با Ramp.",
    category: "commerce",
  },
  {
    id: "razorpay",
    name: "ریزرپی",
    nameEn: "Razorpay",
    description: "پردازش پرداخت‌ها، برداشت‌ها و اشتراک‌ها با Razorpay.",
    category: "commerce",
  },
  {
    id: "replicate",
    name: "ریپلیکیت",
    nameEn: "Replicate",
    description: "اجرای مدل‌های هوش مصنوعی و مدیریت پیش‌بینی‌ها در Replicate.",
    category: "developer",
  },
  {
    id: "resend",
    name: "ری‌سند",
    nameEn: "Resend",
    description:
      "ارسال و مدیریت ایمیل با Resend. به یک حساب کاربری Resend و تأیید دامنه فرستنده مورد نیاز ارائه‌دهنده نیاز دارد.",
    category: "developer",
  },
  {
    id: "rudderstack",
    name: "رادراستک",
    nameEn: "RudderStack",
    description: "مدیریت خطوط لوله داده مشتری و ردیابی رویدادها.",
    category: "data",
  },
  {
    id: "sp-global",
    name: "اس‌اند‌پی گلوبال",
    nameEn: "S&P Global",
    description: "دسترسی به داده‌های بازار، رتبه‌بندی‌ها و پژوهش‌های S&P Global.",
    category: "data",
  },
  {
    id: "sanity",
    name: "سنیتی",
    nameEn: "Sanity",
    description: "مدیریت محتوا، اسکیماها و دارایی‌ها در Sanity.",
    category: "content",
  },
  {
    id: "scholar-gateway",
    name: "اسکالر گیت‌وی",
    nameEn: "Scholar Gateway",
    description: "جستجوی مقالات داوری‌شده مجلات Wiley در Scholar Gateway.",
    category: "data",
  },
  {
    id: "scrapegraphai",
    name: "اسکرپ‌گراف‌ای‌آی",
    nameEn: "ScrapeGraphAI",
    description:
      "استخراج داده‌های ساختاریافته وب با ScrapeGraphAI. به یک حساب کاربری ScrapeGraphAI نیاز دارد.",
    category: "developer",
  },
  {
    id: "mercado-pago",
    name: "مرکادو پاگو",
    nameEn: "Mercado Pago",
    description: "پردازش پرداخت‌ها و مدیریت تراکنش‌ها با Mercado Pago.",
    category: "commerce",
  },
  {
    id: "mercury",
    name: "مرکوری",
    nameEn: "Mercury",
    description: "مدیریت بانکداری تجاری، پرداخت‌ها و خزانه‌داری در Mercury.",
    category: "commerce",
  },
  {
    id: "metaview",
    name: "متاویو",
    nameEn: "Metaview",
    description: "ثبت و جستجوی یادداشت‌های ساختاریافته مصاحبه با Metaview.",
    category: "productivity",
  },
  {
    id: "microsoft-365",
    name: "مایکروسافت ۳۶۵",
    nameEn: "Microsoft 365",
    description: "دسترسی به Outlook، Teams، OneDrive و سرویس‌های Microsoft 365.",
    category: "productivity",
  },
  {
    id: "mixpanel",
    name: "میکس‌پنل",
    nameEn: "Mixpanel",
    description: "پرس‌وجوی داده‌های تحلیلی، مدیریت رویدادها و اجرای گزارش‌ها.",
    category: "data",
  },
  {
    id: "monday-com",
    name: "ماندی.کام",
    nameEn: "monday.com",
    description: "مدیریت بردها، آیتم‌ها و گردش‌های کاری در monday.com.",
    category: "productivity",
  },
  {
    id: "moodys",
    name: "مودی‌ز",
    nameEn: "Moody's",
    description: "دسترسی به رتبه‌بندی اعتباری، ریسک و تحلیل‌های مالی Moody's.",
    category: "data",
  },
  {
    id: "morningstar",
    name: "مورنینگ‌استار",
    nameEn: "Morningstar",
    description: "دسترسی به پژوهش‌های سرمایه‌گذاری، داده صندوق‌ها و تحلیل‌های مالی.",
    category: "data",
  },
  {
    id: "motherduck",
    name: "مادر‌داک",
    nameEn: "MotherDuck",
    description: "پرس‌وجو و مدیریت پایگاه‌های داده DuckDB بدون سرور در MotherDuck.",
    category: "developer",
  },
  {
    id: "msci",
    name: "ام‌اس‌سی‌آی",
    nameEn: "MSCI",
    description: "دسترسی به شاخص‌ها، رتبه‌بندی‌های ESG و تحلیل‌های سرمایه‌گذاری از MSCI.",
    category: "data",
  },
  {
    id: "mt-newswires",
    name: "ام‌تی نیوزوایزر",
    nameEn: "MT Newswires",
    description: "دسترسی به اخبار مالی لحظه‌ای و تحلیل‌های بازار از MT Newswires.",
    category: "data",
  },
  {
    id: "neon",
    name: "نئون",
    nameEn: "Neon",
    description: "مدیریت پایگاه‌های داده Neon Postgres، شاخه‌ها و پرس‌وجوها.",
    category: "developer",
  },
  {
    id: "netlify",
    name: "نتلیفای",
    nameEn: "Netlify",
    description: "مدیریت سایت‌ها، استقرارها و توابع بدون سرور در Netlify.",
    category: "developer",
  },
  {
    id: "new-relic",
    name: "نیو رلیک",
    nameEn: "New Relic",
    description: "پرس‌وجوی داده‌های رصدپذیری، مدیریت هشدارها و داشبوردها.",
    category: "developer",
  },
  {
    id: "octagon",
    name: "اکتاگون",
    nameEn: "Octagon",
    description: "ساخت و مدیریت گردش‌های کاری عامل‌های هوش مصنوعی خودکار با Octagon.",
    category: "developer",
  },
  {
    id: "omi",
    name: "اومی",
    nameEn: "Omi",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "productivity",
  },
  {
    id: "hugging-face",
    name: "هاگینگ فیس",
    nameEn: "Hugging Face",
    description:
      "مرور، اجرا و مدیریت مدل‌ها و مجموعه‌داده‌های هوش مصنوعی در Hugging Face.",
    category: "developer",
  },
  {
    id: "hyper3d-rodin",
    name: "هایپر۳دی رودین",
    nameEn: "Hyper3D Rodin",
    description:
      "تولید مدل‌های سه‌بعدی از متن یا تصویر با Hyper3D Rodin. به یک حساب کاربری Hyper3D نیاز دارد؛ تولیدها از اعتبار فضای کاری شما استفاده می‌کنند.",
    category: "content",
  },
  {
    id: "ifttt",
    name: "آی‌اف‌تی‌تی‌تی",
    nameEn: "IFTTT",
    description: "اجرای اپلت‌ها و خودکارسازی گردش‌های کاری میان سرویس‌ها با IFTTT.",
    category: "productivity",
  },
  {
    id: "imagekit",
    name: "ایمیج‌کیت",
    nameEn: "ImageKit",
    description: "بارگذاری، تبدیل و مدیریت تصاویر و رسانه‌ها.",
    category: "content",
  },
  {
    id: "indeed",
    name: "ایندیید",
    nameEn: "Indeed",
    description:
      "جستجوی آگهی‌های شغلی و انتشار موقعیت‌های شغلی برای کارفرمایان در Indeed.",
    category: "productivity",
  },
  {
    id: "instantdb",
    name: "اینستنت‌دی‌بی",
    nameEn: "InstantDB",
    description: "پرس‌وجو و مدیریت پایگاه‌های داده لحظه‌ای با InstantDB.",
    category: "developer",
  },
  {
    id: "intercom",
    name: "اینترکام",
    nameEn: "Intercom",
    description: "مدیریت گفتگوها، مخاطبین و مقالات در Intercom.",
    category: "commerce",
  },
  {
    id: "jam",
    name: "جم",
    nameEn: "Jam",
    description: "ثبت و اشتراک گزارش‌های باگ با اسکرین‌شات و گزارش‌های کنسول.",
    category: "developer",
  },
  {
    id: "jotform",
    name: "جوت‌فرم",
    nameEn: "Jotform",
    description: "ساخت فرم‌ها، جمع‌آوری پاسخ‌ها و مدیریت گردش‌های کاری در Jotform.",
    category: "productivity",
  },
  {
    id: "klaviyo",
    name: "کلاویو",
    nameEn: "Klaviyo",
    description: "مدیریت ایمیل، پیامک و بخش‌بندی مشتریان در Klaviyo.",
    category: "commerce",
  },
  {
    id: "krisp",
    name: "کریسپ",
    nameEn: "Krisp",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "productivity",
  },
  {
    id: "lara",
    name: "لارا",
    nameEn: "Lara",
    description:
      "ترجمه متن و اسناد با Lara Translate. به یک حساب کاربری Lara Translate نیاز دارد.",
    category: "content",
  },
  {
    id: "lilt",
    name: "لیلت",
    nameEn: "Lilt",
    description: "ترجمه و بومی‌سازی محتوا در مقیاس سازمانی با Lilt.",
    category: "content",
  },
  {
    id: "local-falcon",
    name: "لوکال فالکون",
    nameEn: "Local Falcon",
    description: "ردیابی رتبه‌بندی جستجوی محلی و دیده‌شدن با Local Falcon.",
    category: "data",
  },
  {
    id: "lorikeet",
    name: "لوریکیت",
    nameEn: "Lorikeet",
    description:
      "استقرار عامل‌های هوش مصنوعی برای حل مسائل پشتیبانی مشتریان با Lorikeet.",
    category: "commerce",
  },
  {
    id: "lseg",
    name: "ال‌اس‌ای‌جی",
    nameEn: "LSEG",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "data",
  },
  {
    id: "debugg-ai",
    name: "دیباگ ای‌آی",
    nameEn: "Debugg AI",
    description:
      "ساخت و اجرای آزمایش‌های خودکار مرورگر با Debugg AI. به یک حساب کاربری Debugg AI نیاز دارد.",
    category: "developer",
  },
  {
    id: "devrev",
    name: "دورِو",
    nameEn: "DevRev",
    description: "مدیریت تیکت‌های پشتیبانی و مسائل مهندسی در DevRev.",
    category: "developer",
  },
  {
    id: "dexpaprika",
    name: "دکس‌پاپریکا",
    nameEn: "DexPaprika",
    description:
      "جستجوی قیمت‌ها، استخرها و داده توکن‌های صرافی غیرمتمرکز در زنجیره‌ها. به حساب کاربری نیاز ندارد.",
    category: "data",
  },
  {
    id: "dice",
    name: "دایس",
    nameEn: "Dice",
    description: "جستجوی مشاغل فناوری و ارتباط با استعدادهای فناوری در Dice.",
    category: "productivity",
  },
  {
    id: "dodo-payments",
    name: "دودو پیمنتس",
    nameEn: "Dodo Payments",
    description: "پردازش پرداخت‌ها و مدیریت اشتراک‌ها با Dodo Payments.",
    category: "commerce",
  },
  {
    id: "edubase",
    name: "ادوبیس",
    nameEn: "Edubase",
    description:
      "دسترسی به محتوای آموزشی و گردش‌های کاری با Edubase. به یک حساب کاربری Edubase نیاز دارد.",
    category: "content",
  },
  {
    id: "egnyte",
    name: "اگنایت",
    nameEn: "Egnyte",
    description: "دسترسی و مدیریت فایل‌ها و پوشه‌ها در Egnyte.",
    category: "productivity",
  },
  {
    id: "enterpret-wisdom",
    name: "اینترپرت ویزدم",
    nameEn: "Enterpret Wisdom",
    description: "کاوش بازخورد مشتریان با هوش مصنوعی زبان طبیعی در Enterpret Wisdom.",
    category: "data",
  },
  {
    id: "espressif-rainmaker",
    name: "اسپرسیف رین‌میکر",
    nameEn: "Espressif RainMaker",
    description:
      "مدیریت دستگاه‌ها و خودکارسازی‌ها در ESP RainMaker. به یک حساب کاربری RainMaker با دستگاه‌های ثبت‌شده نیاز دارد.",
    category: "developer",
  },
  {
    id: "exa",
    name: "اکسا",
    nameEn: "Exa",
    description: "جستجوی وب و جستجوی مستندات کد با Exa.",
    category: "data",
  },
  {
    id: "fellow",
    name: "فلو",
    nameEn: "Fellow",
    description: "ضبط جلسات و مدیریت یادداشت‌ها و اقدامات در Fellow.",
    category: "productivity",
  },
  {
    id: "fever-event-discovery",
    name: "فیور ایونت دیسکاوری",
    nameEn: "Fever Event Discovery",
    description: "کشف و رزرو رویدادها و تجربه‌های زنده با Fever.",
    category: "commerce",
  },
  {
    id: "figma",
    name: "فیگما",
    nameEn: "Figma",
    description: "دسترسی به طراحی‌ها، فایل‌ها و اجزای Figma.",
    category: "content",
  },
  {
    id: "financial-datasets",
    name: "فایننشال دیتاستس",
    nameEn: "Financial Datasets",
    description:
      "پرس‌وجوی صورت‌های مالی، قیمت‌های بازار و داده‌های شرکت‌ها. به یک حساب کاربری Financial Datasets نیاز دارد.",
    category: "data",
  },
  {
    id: "firecrawl",
    name: "فایرکراول",
    nameEn: "Firecrawl",
    description:
      "جستجو، اسکرپ، خزش و استخراج محتوای وب با Firecrawl. به یک حساب کاربری Firecrawl و اعتبار مصرف ارائه‌دهنده نیاز دارد.",
    category: "developer",
  },
  {
    id: "fireflies",
    name: "فایرفلایز",
    nameEn: "Fireflies",
    description: "جستجو و خلاصه‌سازی رونوشت‌ها و یادداشت‌های جلسات از Fireflies.",
    category: "productivity",
  },
  {
    id: "fiscal-ai",
    name: "فیسکال.ai",
    nameEn: "Fiscal.ai",
    description:
      "دسترسی به داده‌های بنیادی، پرونده‌ها و پژوهش‌های مبتنی بر هوش مصنوعی از Fiscal.ai.",
    category: "data",
  },
  {
    id: "gamma",
    name: "گاما",
    nameEn: "Gamma",
    description: "ساخت و ویرایش ارائه‌ها و اسناد مبتنی بر هوش مصنوعی در Gamma.",
    category: "content",
  },
  {
    id: "gitlab",
    name: "گیت‌لب",
    nameEn: "GitLab",
    description: "مدیریت مخزن‌ها، درخواست‌های ادغام، مسائل و CI/CD در GitLab.",
    category: "developer",
  },
  {
    id: "glif",
    name: "گلیف",
    nameEn: "Glif",
    description: "کشف و اجرای گردش‌های کاری Glif. به یک حساب کاربری Glif نیاز دارد.",
    category: "content",
  },
  {
    id: "google-chat",
    name: "گوگل چت",
    nameEn: "Google Chat",
    description: "جستجوی گفتگوها و خواندن و ارسال پیام‌ها در Google Chat.",
    category: "productivity",
  },
  {
    id: "google-docs",
    name: "گوگل داکس",
    nameEn: "Google Docs",
    description: "خواندن و ویرایش اسناد Google Docs.",
    category: "productivity",
  },
  {
    id: "google-maps-code-assist",
    name: "گوگل مپس کد اسسیست",
    nameEn: "Google Maps Code Assist",
    description:
      "جستجوی مستندات و نمونه‌کدهای Google Maps Platform. مکان‌ها، مسیرها یا داده نقشه را برنمی‌گرداند.",
    category: "developer",
  },
  {
    id: "google-search-console",
    name: "گوگل سرچ کنسول",
    nameEn: "Google Search Console",
    description:
      "تحلیل مالکیت‌ها، عملکرد جستجو و تغییرات دوره‌ای در Google Search Console.",
    category: "data",
  },
  {
    id: "google-slides",
    name: "گوگل اسلایدز",
    nameEn: "Google Slides",
    description: "خواندن و ویرایش ارائه‌ها در Google Slides.",
    category: "content",
  },
  {
    id: "cloudflare-observability",
    name: "کلادفلر ابزروابیلیتی",
    nameEn: "Cloudflare Observability",
    description: "پرس‌وجوی تحلیل‌ها، لاگ‌ها و داده‌های عملکرد از Cloudflare.",
    category: "developer",
  },
  {
    id: "cloudflare-radar",
    name: "کلادفلر رادار",
    nameEn: "Cloudflare Radar",
    description: "دسترسی به بینش‌های ترافیک اینترنت، امنیت و عملکرد.",
    category: "data",
  },
  {
    id: "cloudinary",
    name: "کلودینری",
    nameEn: "Cloudinary",
    description: "بارگذاری، تبدیل و تحویل تصاویر و ویدیو با Cloudinary.",
    category: "content",
  },
  {
    id: "coinmarketcap",
    name: "کوین‌مارکت‌کپ",
    nameEn: "CoinMarketCap",
    description: "دسترسی به داده بازار رمزارزها، قیمت‌ها و رتبه‌بندی‌ها.",
    category: "data",
  },
  {
    id: "coinstats",
    name: "کوین‌استتس",
    nameEn: "CoinStats",
    description:
      "پرس‌وجوی داده بازار رمزارزها و پرتفوی‌ها با CoinStats. به یک حساب کاربری CoinStats نیاز دارد.",
    category: "data",
  },
  {
    id: "common-room",
    name: "کامن روم",
    nameEn: "Common Room",
    description:
      "یکپارچه‌سازی سیگنال‌های خریدار و داده جامعه برای ورود به بازار با Common Room.",
    category: "commerce",
  },
  {
    id: "consensus",
    name: "کانسنسوس",
    nameEn: "Consensus",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "data",
  },
  {
    id: "contentful",
    name: "کانتنت‌فول",
    nameEn: "Contentful",
    description: "مدیریت محتوا، ورودی‌ها و دارایی‌ها در Contentful.",
    category: "content",
  },
  {
    id: "context7",
    name: "کانتکست۷",
    nameEn: "Context7",
    description:
      "Context7 مستندات به‌روز و نمونه‌کدهای کتابخانه‌ها و چارچوب‌ها را ارائه می‌دهد.",
    category: "developer",
  },
  {
    id: "craft",
    name: "کرافت",
    nameEn: "Craft",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "productivity",
  },
  {
    id: "crossbeam",
    name: "کراس‌بیم",
    nameEn: "Crossbeam",
    description: "مقایسه هم‌پوشانی حساب‌ها و داده شرکای تجاری در Crossbeam.",
    category: "commerce",
  },
  {
    id: "daloopa",
    name: "دالوپا",
    nameEn: "Daloopa",
    description:
      "دسترسی به داده‌های بنیادی و شاخص‌های کلیدی شرکت‌های بورسی با منبع مرتبط در Daloopa.",
    category: "data",
  },
  {
    id: "dart",
    name: "دارت",
    nameEn: "Dart",
    description: "مدیریت وظایف و پروژه‌ها در Dart.",
    category: "productivity",
  },
  {
    id: "dataforseo",
    name: "دیتافورسئو",
    nameEn: "DataForSEO",
    description:
      "تحقیق نتایج جستجو، کلمات کلیدی، رقبا، بک‌لینک‌ها و سایر داده‌های بهینه‌سازی موتور جستجو.",
    category: "data",
  },
  {
    id: "datahub-cloud",
    name: "دیتاهاب کلاد",
    nameEn: "DataHub Cloud",
    description:
      "جستجو و کاوش متاداده در DataHub Cloud. به یک حساب کاربری DataHub Cloud نیاز دارد؛ نمونه‌های خودمیزبان DataHub Core توسط این نقطه پایانی پشتیبانی نمی‌شوند.",
    category: "developer",
  },
  {
    id: "day-ai",
    name: "دی ای‌آی",
    nameEn: "Day AI",
    description: "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.",
    category: "productivity",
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
