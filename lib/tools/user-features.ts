/**
 * User-submitted features pasted into the Kodra site.
 *
 * Honesty rules:
 * - These are third-party integrations / skills submitted by the user.
 * - None of them are Kodra products, none are implemented by Kodra, and
 *   none carry a real href. They are presented as status: soon previews.
 * - Clicking a card only shows an honest notice; no network request is made.
 */

export type UserFeatureSource = "claude-code" | "auth0";

export type UserFeature = {
  id: string;
  title: string;
  description: string;
  source: UserFeatureSource;
};

export const USER_FEATURES: ReadonlyArray<UserFeature> = [
  {
    id: "uf-1",
    title: "توسعه عامل برای کلود کد",
    description: "ایجاد، پیکربندی و بهینه‌سازی زیرعامل‌های مستقل را در اکوسیستم افزونه Claude Code هدایت می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-2",
    title: "راهنمای توسعه عامل",
    description: "چارچوب‌های استاندارد و بهترین شیوه‌ها را برای ساخت زیرعامل‌های مستقل در افزونه‌های Claude Code ارائه می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-3",
    title: "هنر الگوریتمی و طراحی مولد",
    description: "هنر الگوریتمی تعاملی و بسیار ماهرانه و طرح‌های اولیه واکنش‌گرای p5.js را با تصادفی بودن ایجاد می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-4",
    title: "سبک برند انسان‌محور",
    description: "رنگ‌های رسمی برند، تایپوگرافی و دستورالعمل‌های بصری آنتروپیک را در ارائه‌ها، ماکت‌ها و مصنوعات دیجیتال اعمال می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-5",
    title: "ساخت برنامه MCP (ابزارک‌های رابط کاربری)",
    description: "امکان ایجاد ویجت‌ها و کامپوننت‌های رابط کاربری تعاملی را برای سرورهای MCP فراهم می‌کند که مستقیماً در رابط مکالمه کلود رندر می‌شوند.",
    source: "claude-code",
  },
  {
    id: "uf-6",
    title: "ساخت سرور MCP",
    description: "توسعه‌دهندگان را در چرخه کامل طراحی، چارچوب‌بندی و استقرار سرورهای پروتکل Model Context برای Claude راهنمایی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-7",
    title: "طراحی بصری بوم",
    description: "با استفاده از فلسفه‌های طراحی سفارشی، هنرهای تجسمی در سطح موزه، پوسترها و طرح‌های مینیمالیستی را در قالب‌های PDF و PNG تولید می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-8",
    title: "کارت پیوتر بادی",
    description: "توسعه و استقرار برنامه‌های MicroPython را برای دستگاه دستی M5Stack Cardputer ساده می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-9",
    title: "ادغام API کلود",
    description: "مرجع بلادرنگ، الگوهای کد و بهترین شیوه‌های SDK را برای ساخت برنامه‌های مبتنی بر LLM با Claude ارائه می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-10",
    title: "توصیه‌گر اتوماسیون کلود",
    description: "الگوهای کدبیس را تجزیه و تحلیل می‌کند تا اتوماسیون‌های سفارشی Claude Code شامل hookها، skillها، subagentها و سرورهای MCP را پیشنهاد دهد.",
    source: "claude-code",
  },
  {
    id: "uf-11",
    title: "توسعه فرمان کلود کد",
    description: "به توسعه‌دهندگان این امکان را می‌دهد تا دستورات اسلش سفارشی را برای خودکارسازی گردش‌های کاری مکرر Claude Code بسازند، پیکربندی کنند و سازماندهی کنند.",
    source: "claude-code",
  },
  {
    id: "uf-12",
    title: "توسعه قلاب کلود کد",
    description: "ایجاد اتوماسیون مبتنی بر رویداد، اعتبارسنجی ابزار و گردش‌های کاری سفارشی را با استفاده از قلاب‌های افزونه Claude Code ساده می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-13",
    title: "ساختار افزونه کلود کد",
    description: "توسعه و سازماندهی افزونه‌های کلود کد را با استفاده از الگوهای دایرکتوری رسمی و پیکربندی‌های مانیفست، استانداردسازی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-14",
    title: "راهنمای ساختار افزونه کلود کد",
    description: "معماری و طرح‌بندی دایرکتوری را برای ایجاد افزونه‌های قوی، قابل حمل و قابل نگهداری Claude Code استانداردسازی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-15",
    title: "الگوی مهارت کلود کد",
    description: "یک مرجع استاندارد و الگوی ساختاری برای توسعه مهارت‌های افزونه سفارشی Claude Code ارائه می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-16",
    title: "کلود اسکیل کریتور",
    description: "با استفاده از ارزیابی‌های خودکار و بهینه‌سازی عملکرد، مهارت‌های سفارشی Claude Code را تولید، اصلاح و ارزیابی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-17",
    title: "راهنمای توسعه‌دهنده مهارت کلود",
    description: "یک مرجع و الگوی استاندارد برای ایجاد مهارت‌های افزونه Claude Code با کیفیت بالا ارائه می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-18",
    title: "الگوی مهارت کلود",
    description: "یک ساختار استاندارد و اسکلتی برای توسعه مهارت‌های سفارشی Claude Code ارائه می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-19",
    title: "بهبود دهنده متن CLAUDE.md",
    description: "فایل‌های CLAUDE.md را ممیزی و بهینه می‌کند تا بهترین زمینه پروژه ممکن و گردش‌های کاری عملی را برای کلود فراهم کند.",
    source: "claude-code",
  },
  {
    id: "uf-20",
    title: "بهینه‌ساز پروژه CLAUDE.md",
    description: "فایل‌های CLAUDE.md را ممیزی و بهینه می‌کند تا زمینه دقیق پروژه و گردش‌های کاری قابل اجرا را در اختیار Claude Code قرار دهد.",
    source: "claude-code",
  },
  {
    id: "uf-21",
    title: "مدیریت دسترسی در دیسکورد",
    description: "دسترسی به کانال‌های دیسکورد، تأیید جفت‌سازی و سیاست‌های ارتباطی را برای ربات‌های دیسکورد یکپارچه‌شده با کلود مدیریت می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-22",
    title: "مدیر دسترسی دیسکورد",
    description: "کنترل‌های دسترسی امن، جفت‌سازی‌های کاربری و سیاست‌های کانال را برای ادغام Discord مدیریت می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-23",
    title: "تنظیم‌کننده ربات دیسکورد",
    description: "اتصالات ربات Discord را برای تعاملات یکپارچه Claude Code پیکربندی و ایمن می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-24",
    title: "پیکربندی کانال دیسکورد",
    description: "با مدیریت توکن‌های امنیتی و سیاست‌های دسترسی کاربر، ادغام ربات Discord را پیکربندی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-25",
    title: "گردش کار تألیف مشترک سند",
    description: "کاربران را از طریق یک گردش کار سه مرحله‌ای ساختاریافته و تکرارشونده برای نوشتن، اصلاح و ارزیابی مستندات فنی و پیشنهادها راهنمایی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-26",
    title: "اتوماسیون اسناد DOCX",
    description: "اسناد حرفه‌ای مایکروسافت ورد (.docx) را با طرح‌بندی‌ها، جداول و قالب‌بندی دقیق تولید، ویرایش و تجزیه و تحلیل می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-27",
    title: "الگوی مهارت فرماندهی نمونه",
    description: "پیاده‌سازی دستورات اسلش سفارشی فراخوانی شده توسط کاربر را با استفاده از فرمت Claude Code SKILL.md نشان می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-28",
    title: "نمونه الگوی دستور",
    description: "گزینه‌های طرح‌بندی و پیکربندی استاندارد برای ساخت مهارت‌های سفارشی Claude Code که توسط کاربر فراخوانی می‌شوند را نشان می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-29",
    title: "اتوماسیون اکسل و صفحات گسترده (XLSX)",
    description: "ایجاد، ویرایش، قالب‌بندی و اعتبارسنجی ریاضی صفحات گسترده حرفه‌ای اکسل و فایل‌های داده جدولی را خودکار می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-30",
    title: "طراحی ظاهری",
    description: "با به‌کارگیری اصول طراحی استودیوی بوتیک و سیستم‌های بصری هدفمند، رابط‌های کاربری متمایز و خودمحوری ایجاد می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-31",
    title: "توسعه هوک برای کلود کد",
    description: "راهنمایی‌ها و الگوهای جامعی برای پیاده‌سازی خودکارسازی رویدادمحور و قلاب‌های اعتبارسنجی ایمنی در افزونه‌های Claude Code ارائه می‌دهد.",
    source: "claude-code",
  },
  {
    id: "uf-32",
    title: "نویسنده قانون Hookify",
    description: "ایجاد و پیکربندی گاردریل‌های سفارشی و قوانین رفتاری مختص پروژه را برای عامل Claude Code خودکار می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-33",
    title: "نوشتن قانون با هوکیفای",
    description: "با تعریف محرک‌های سفارشی برای کلود کد، گاردریل‌های توسعه را اعمال می‌کند و گردش‌های کاری خاص پروژه را خودکار می‌سازد.",
    source: "claude-code",
  },
  {
    id: "uf-34",
    title: "مدیریت دسترسی به iMessage",
    description: "کنترل دسترسی، درخواست‌های جفت‌سازی و سیاست‌های ارتباطی را برای کانال ادغام iMessage مدیریت می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-35",
    title: "مدیر دسترسی iMessage",
    description: "مجوزهای کاربر، کدهای جفت‌سازی و سیاست‌های امنیتی را برای کانال ارتباطی Claude iMessage مدیریت می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-36",
    title: "پیکربندی کانال iMessage",
    description: "با بررسی دسترسی کامل به دیسک و مدیریت لیست‌های مجاز مخاطبین برای پیام‌رسانی ایمن، تنظیمات کانال iMessage را پیکربندی و تأیید می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-37",
    title: "پیکربندی iMessage",
    description: "راه‌اندازی کانال iMessage، سیاست‌های دسترسی و وضعیت مجوز برای ادغام Claude Code را مدیریت و عیب‌یابی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-38",
    title: "سازنده زمین بازی تعاملی",
    description: "محیط‌های HTML مستقلی را با کنترل‌های تعاملی و پیش‌نمایش‌های زنده ایجاد می‌کند تا طرح‌ها، کدها و ساختارهای داده را به صورت بصری بررسی کند.",
    source: "claude-code",
  },
  {
    id: "uf-39",
    title: "دستیار ارتباطات داخلی",
    description: "ارتباطات داخلی ساختاریافته، به‌روزرسانی‌های پروژه و اطلاعیه‌های تیمی را با استفاده از قالب‌های سازمانی استاندارد تولید می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-40",
    title: "M5Stack Cardputy Buddy",
    description: "توسعه برنامه MicroPython و مدیریت دستگاه را برای پلتفرم سخت‌افزاری M5Stack Cardputer ساده می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-41",
    title: "آموزش دستگاه M5Stack",
    description: "راه‌اندازی سرتاسری دستگاه‌های M5Stack ESP32 شامل تشخیص USB، فلش کردن فریمور و نصب برنامه MicroPython را خودکار می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-42",
    title: "حل کننده المپیاد ریاضی",
    description: "مسائل ریاضی سطح بالای رقابتی را با استفاده از استدلال تخاصمی دقیق و اعتبارسنجی اثبات زمینه‌ای جدید حل و تأیید می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-43",
    title: "سازنده اپلیکیشن و رابط کاربری MCP",
    description: "ویجت‌ها و کامپوننت‌های رابط کاربری تعاملی را برای سرورهای MCP توسعه می‌دهد تا تجربیات بصری غنی را در رابط‌های چت هوش مصنوعی ایجاد کند.",
    source: "claude-code",
  },
  {
    id: "uf-44",
    title: "ادغام MCP",
    description: "با استفاده از پروتکل Model Context (MCP)، سرویس‌ها و APIهای خارجی را در افزونه‌های Claude Code ادغام می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-45",
    title: "سازنده سرور MCP",
    description: "سرورهای پروتکل زمینه مدل (MCP) با کیفیت بالا را در پایتون و تایپ اسکریپت می‌سازد تا APIها و سرویس‌های خارجی را با LLMها ادغام کند.",
    source: "claude-code",
  },
  {
    id: "uf-46",
    title: "سازنده بسته MCPB",
    description: "سرورهای محلی پروتکل زمینه مدل (MCP) را در بسته‌های مستقل و قابل توزیعی که بدون وابستگی‌های خارجی اجرا می‌شوند، بسته‌بندی می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-47",
    title: "سازنده سرور MCPB",
    description: "سرورهای محلی پروتکل زمینه مدل (MCP) را در بسته‌های مستقل بسته‌بندی می‌کند تا توزیع و نصب آن بدون وابستگی‌های خارجی آسان باشد.",
    source: "claude-code",
  },
  {
    id: "uf-48",
    title: "یکپارچه‌سازی اندروید با Auth0.NET",
    description: "احراز هویت امن Auth0 و مدیریت توکن را با استفاده از Chrome Custom Tabs و PKCE در برنامه‌های اندروید .NET ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-49",
    title: "تولیدکننده صفحه نمایش ACUL از Auth0",
    description: "صفحات ورود پیشرفته سفارشی جهانی (ACUL) Auth0 آماده برای اجرا و کاملاً سفارشی را با استفاده از React یا Vanilla JS تولید می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-50",
    title: "ادغام Auth0 اندروید",
    description: "مدیریت ورود، خروج و اعتبارنامه امن Auth0 را در برنامه‌های اندروید کاتلین و جاوا ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-51",
    title: "مهاجرت‌دهنده‌ی Auth0 اندروید SDK نسخه ۴",
    description: "با بررسی پیش‌نیازهای پلتفرم و بازسازی ایمن سایت‌های فراخوانی API معیوب، ارتقاء Auth0 SDK یک برنامه اندروید از نسخه ۳ به نسخه ۴ را خودکار می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-52",
    title: "ادغام Auth0 Angular",
    description: "ورود، خروج، محافظ‌های مسیر و رهگیرهای HTTP مربوط به Auth0 را در برنامه‌های Angular ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-53",
    title: "احراز هویت Auth0 ASP.NET Core",
    description: "احراز هویت، ورود، خروج و پروفایل‌های کاربری مبتنی بر کوکی Auth0 امن را در برنامه‌های ASP.NET Core MVC، Razor Pages یا Blazor Server ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-54",
    title: "Auth0 ASP.NET Core Web API",
    description: "نقاط پایانی ASP.NET Core Web API را با استفاده از اعتبارسنجی توکن Auth0 JWT Bearer، بررسی دامنه و اتصال DPoP ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-55",
    title: "احراز هویت Auth0 برای .NET iOS",
    description: "احراز هویت امن Auth0 و مدیریت توکن را با استفاده از ASWebAuthenticationSession و PKCE در برنامه‌های iOS .NET ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-56",
    title: "احراز هویت Auth0 برای .NET MAUI",
    description: "ورود، خروج و مدیریت توکن پایدار Auth0 امن را در برنامه‌های چند پلتفرمی .NET MAUI ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-57",
    title: "برندسازی Auth0",
    description: "رابط‌های کاربری Auth0 Universal Login را به گونه‌ای طراحی و سفارشی می‌کند که به طور یکپارچه با هویت بصری و صدای برند شما مطابقت داشته باشد.",
    source: "auth0",
  },
  {
    id: "uf-58",
    title: "مدیریت مستاجر Auth0 CLI",
    description: "منابع، برنامه‌ها، APIها، کاربران و اقدامات بدون سرور Auth0 را مستقیماً از خط فرمان مدیریت می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-59",
    title: "دامنه‌های سفارشی Auth0",
    description: "راه‌اندازی، تأیید و مدیریت دامنه‌های ورود سفارشی Auth0 را خودکار و هدایت می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-60",
    title: "راهنمای اتصال توکن Auth0 DPoP",
    description: "توکن‌های دسترسی API را با اتصال رمزنگاری‌شده آنها به جفت کلیدهای کلاینت ایمن می‌کند تا از سرقت توکن و حملات بازپخش جلوگیری شود.",
    source: "auth0",
  },
  {
    id: "uf-61",
    title: "ادغام با Auth0 Expo",
    description: "با استفاده از افزونه Expo Config، احراز هویت Auth0، خروج از سیستم و مدیریت نشست را در برنامه‌های موبایل Expo ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-62",
    title: "ادغام Auth0 Express",
    description: "احراز هویت مبتنی بر جلسه امن، مسیرهای محافظت‌شده و قابلیت‌های ورود/خروج Auth0 را در برنامه‌های Express.js ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-63",
    title: "ادغام API با FastAPI در Auth0",
    description: "نقاط پایانی FastAPI را با استفاده از اعتبارسنجی توکن JWT Bearer بدون وضعیت، مجوز دامنه و ادغام Auth0 ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-64",
    title: "امنیت API فستیفای Auth0",
    description: "نقاط پایانی API فستیفای را با اعتبارسنجی توکن JWT Bearer بدون وضعیت و احراز هویت مبتنی بر دامنه با استفاده از Auth0 ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-65",
    title: "ادغام سریع Auth0",
    description: "محافظت از ورود، خروج و مسیر مبتنی بر نشست امن را در برنامه‌های وب Fastify ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-66",
    title: "ادغام فلاسک Auth0",
    description: "احراز هویت امن مبتنی بر جلسه را با استفاده از Auth0 در برنامه‌های وب Flask ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-67",
    title: "ادغام بومی Auth0 Flutter",
    description: "احراز هویت امن Auth0، ورود، خروج و ذخیره‌سازی اطلاعات بیومتریک را در برنامه‌های iOS و اندروید Flutter ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-68",
    title: "یکپارچه‌سازی وب با فلاتر در Auth0",
    description: "احراز هویت Auth0 را با استفاده از SDK های رسمی و گردش‌های کاری پیکربندی خودکار، در برنامه‌های وب Flutter ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-69",
    title: "میان‌افزار JWT از Auth0 Go",
    description: "با ادغام اعتبارسنجی توکن Auth0 JWT Bearer و احراز هویت مبتنی بر دامنه، نقاط انتهایی Go HTTP API را ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-70",
    title: "ادغام خازن زاویه‌ای یونی Auth0",
    description: "با استفاده از Capacitor برای استقرار بومی iOS و اندروید، ورود، خروج و پیوند عمیق امن Auth0 را در برنامه‌های Ionic Angular ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-71",
    title: "واکنش یونی Auth0 (خازن)",
    description: "احراز هویت Auth0، ورود جهانی و لینک‌دهی عمیق را با استفاده از Capacitor در برنامه‌های موبایل Ionic React ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-72",
    title: "ادغام Auth0 با Ionic Vue",
    description: "با استفاده از Capacitor برای iOS و اندروید، ورود، خروج و لینک‌دهی عمیق Auth0 را در برنامه‌های Ionic Vue ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-73",
    title: "یکپارچه‌سازی Auth0 با جاوا MVC",
    description: "با استفاده از کتابخانه mvc-auth-commons، مدیریت ورود، خروج و فراخوانی مجدد Auth0 را در برنامه‌های وب مبتنی بر Java Servlet ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-74",
    title: "ادغام API لاراول با Auth0",
    description: "نقاط پایانی API لاراول را با اعتبارسنجی توکن بدون وضعیت Auth0 JWT Bearer و بررسی‌های پویای مجوز، ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-75",
    title: "ادغام Auth0 با لاراول",
    description: "ورود، خروج و پروفایل‌های کاربری Auth0 مبتنی بر جلسه و امن را در برنامه‌های وب لاراول ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-76",
    title: "راهنمای مهاجرت Auth0",
    description: "کاربران، پیکربندی‌های احراز هویت و اعتبارسنجی توکن API را از ارائه‌دهندگان احراز هویت قدیمی به Auth0 منتقل می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-77",
    title: "احراز هویت چند عاملی Auth0 (MFA)",
    description: "احراز هویت چند عاملی و گام به گام قوی را در برنامه‌ها ادغام می‌کند تا از حساب‌های کاربری محافظت کرده و تراکنش‌های حساس را ایمن سازد.",
    source: "auth0",
  },
  {
    id: "uf-78",
    title: "ادغام Auth0 Next.js",
    description: "احراز هویت Auth0، مسیرهای ورود/خروج و محافظت از مسیر مدیریت‌شده توسط نشست را در برنامه‌های Next.js ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-79",
    title: "ادغام Auth0 Nuxt",
    description: "احراز هویت امن Auth0، مدیریت جلسه سمت سرور و محافظت از مسیر را در برنامه‌های Nuxt 3 و Nuxt 4 ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-80",
    title: "ادغام API PHP با Auth0",
    description: "نقاط پایانی API PHP بدون وضعیت را با اعتبارسنجی توکن JWT Bearer و کنترل دسترسی مبتنی بر دامنه با استفاده از SDK رسمی Auth0 ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-81",
    title: "ادغام Auth0 PHP",
    description: "با استفاده از Auth0 PHP SDK، احراز هویت امن مبتنی بر جلسه، ورود، خروج کاربر و مدیریت پروفایل را در برنامه‌های وب PHP ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-82",
    title: "شروع سریع Auth0",
    description: "چارچوب برنامه شما را شناسایی کرده و گردش کار بهینه احراز هویت Auth0 را پیکربندی می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-83",
    title: "ادغام Auth0 React",
    description: "ورود، خروج، مسیرهای محافظت‌شده و جلسات کاربر Auth0 را در برنامه‌های تک‌صفحه‌ای React ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-84",
    title: "ادغام React Native با Auth0",
    description: "احراز هویت امن Auth0، ورود بیومتریک و لینک‌دهی عمیق بومی را در برنامه‌های React Native ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-85",
    title: "Auth0 SPA JS",
    description: "احراز هویت امن Auth0 و مدیریت توکن را در Vanilla JS، Svelte و برنامه‌های تک صفحه‌ای مستقل از فریم‌ورک ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-86",
    title: "API بوت بهاری Auth0",
    description: "APIهای Spring Boot REST را با اعتبارسنجی توکن JWT Bearer و احراز هویت مبتنی بر دامنه با استفاده از Auth0 ایمن می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-87",
    title: "ادغام Auth0 Swift",
    description: "با استفاده از Auth0.swift SDK، احراز هویت بومی امن، Web Auth و ذخیره‌سازی اطلاعات احراز هویت محافظت‌شده با بیومتریک را در برنامه‌های پلتفرم اپل ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-88",
    title: "مهاجرت به Auth0 Swift نسخه ۳",
    description: "با بررسی میزان استفاده از API و اعمال تغییرات ضروری، برنامه‌های iOS و macOS را از Auth0.swift SDK نسخه ۲ به نسخه ۳ به صورت ایمن منتقل می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-89",
    title: "ادغام Auth0 Vue",
    description: "احراز هویت Auth0، جلسات کاربر و مسیرهای محافظت‌شده را در برنامه‌های تک‌صفحه‌ای Vue 3 ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-90",
    title: "ادغام Auth0 WinForms",
    description: "احراز هویت امن Auth0، ورود، خروج و مدیریت توکن را در برنامه‌های دسکتاپ C# Windows Forms (WinForms) ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-91",
    title: "احراز هویت Auth0 WPF",
    description: "با استفاده از WebView2، ورود، خروج و مدیریت توکن امن Auth0 را در برنامه‌های دسکتاپ WPF ادغام می‌کند.",
    source: "auth0",
  },
  {
    id: "uf-92",
    title: "ادغام حامل اکسپرس OAuth2 JWT",
    description: "نقاط پایانی Node.js و Express API را با استفاده از اعتبارسنجی توکن JWT Bearer و کنترل دسترسی مبتنی بر دامنه، ایمن می‌کند.",
    source: "claude-code",
  },
  {
    id: "uf-93",
    title: "تنظیم احراز هویت و مجوز",
    description:
      "پیکربندی احراز هویت (ورود/خروج) و مجوزدهی مبتنی بر نقش برای سایت‌های Power Pages کد با پشتیبانی از Entra ID، Entra External ID، OIDC، SAML2، WS-Federation، احراز هویت محلی و ارائه‌دهندگان اجتماعی.",
    source: "claude-code",
  },
  {
    id: "uf-94",
    title: "کتاب راهنمای کیفیت",
    description: "یک راهنمای جامع کیفیت نرم‌افزار برای بررسی، تست و بهبود کیفیت کد و فرآیندهای توسعه.",
    source: "claude-code",
  },
  {
    id: "uf-95",
    title: "توسعهٔ Agent برای پلاگین‌های Claude Code",
    description: "راهنمای ساخت Agentهای مستقل با frontmatter YAML، شرایط فعال‌سازی، طراحی system prompt، انتخاب مدل و رنگ برای پلاگین‌های Claude Code.",
    source: "claude-code",
  },
  {
    id: "uf-96",
    title: "کتابخانهٔ پرامپت‌های کاربردی",
    description: "مجموعهٔ بزرگی از پرامپت‌های آماده در دسته‌های آموزش، سلامت، برنامه‌نویسی، بازاریابی، نویسندگی، فلسفه و سرگرمی برای استفاده در چت با هوش مصنوعی.",
    source: "claude-code",
  },
  {
    id: "uf-97",
    title: "پنل تنظیمات ویژگی‌های چت (TypingMind-style)",
    description: "سیستم toggle برای کنترل UI چت: سایدبار، جعبه جستجو، پرامپت‌لایبرری، آپلود سند، انتخاب مدل، 에이전트، پروژه، عملیات پیام، TTS، ورود صوتی و محدودیت دسترسی.",
    source: "claude-code",
  },
];
export function countUserFeaturesBySource(
  features: ReadonlyArray<UserFeature> = USER_FEATURES,
): Record<UserFeatureSource, number> {
  const counts: Record<UserFeatureSource, number> = { "claude-code": 0, auth0: 0 };
  for (const feature of features) {
    counts[feature.source] += 1;
  }
  return counts;
}

