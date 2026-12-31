"use client";

import Link from "next/link";
import {
  BookOpen,
  BrainCircuit,
  CreditCard,
  KeyRound,
  ListChecks,
  Package,
  PackageSearch,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";

type DocSection = {
  id: string;
  icon: typeof BookOpen;
  title: string;
  paragraphs: string[];
  endpoints?: { method: string; path: string; title: string; text: string }[];
  code?: string;
  steps?: string[];
  note?: { tone: "info" | "warn"; text: string };
};

const DOCS: Record<"fa" | "en", { eyebrow: string; title: string; lead: string; nav: string; sections: DocSection[] }> = {
  fa: {
    eyebrow: "مستندات کُدرا",
    title: "راهنمای فنی فروشگاه و APIها",
    lead: "فهرست مسیرهای واقعی API، نحوه احراز هویت، وضعیت صادقانه پرداخت و نکات کار با ابزارهای هوش مصنوعی. همه مسیرها روی همین سرور در دسترس‌اند.",
    nav: "فهرست مطالب",
    sections: [
      {
        id: "overview",
        icon: BookOpen,
        title: "شروع سریع",
        paragraphs: [
          "کُدرا یک فروشگاه محصولات دیجیتال (اسکریپت، ربات، قالب وردپرس، API و اتوماسیون) است. محصولات از پایگاه‌داده خوانده می‌شوند و سفارش‌ها با شماره یکتای KD-xxxxxx ثبت می‌شوند.",
          "احراز هویت با کوکی نشست HttpOnly انجام می‌شود؛ درخواست‌های تغییردهنده باید هدر Origin هم‌مبدأ داشته باشند و بدنه JSON با سقف اندازه واقعی خوانده می‌شود.",
        ],
        steps: [
          "حساب بسازید یا وارد شوید (POST /api/auth/register یا /api/auth/login).",
          "محصولات منتشرشده را از GET /api/products دریافت کنید.",
          "سفارش را با POST /api/orders ثبت کنید (درگاه پرداخت هنوز غیرفعال است).",
          "برای گفتگوی هوش مصنوعی از GET /api/ai/models و POST /api/ai/chat استفاده کنید.",
        ],
      },
      {
        id: "auth",
        icon: KeyRound,
        title: "احراز هویت و نشست",
        paragraphs: [
          "نشست‌ها با کوکی kodra_session و توکن هش‌شده در پایگاه‌داده نگهداری می‌شوند. رمز عبور حداقل ۸ کاراکتر است و شماره موبایل به قالب 09xxxxxxxxx نرمال می‌شود.",
        ],
        endpoints: [
          { method: "POST", path: "/api/auth/register", title: "ثبت‌نام", text: "نام، ایمیل، موبایل، رمز و پذیرش قوانین؛ محدودیت نرخ بر اساس IP." },
          { method: "POST", path: "/api/auth/login", title: "ورود", text: "ورود با ایمیل یا موبایل؛ پس از ۱۰ تلاش ناموفق موقتاً محدود می‌شود." },
          { method: "POST", path: "/api/auth/logout", title: "خروج", text: "نشست فعلی را باطل می‌کند." },
          { method: "GET", path: "/api/auth/me", title: "کاربر فعلی", text: "اطلاعات کاربر واردشده را برمی‌گرداند." },
        ],
      },
      {
        id: "products",
        icon: Package,
        title: "محصولات",
        paragraphs: [
          "محصولات منتشرشده به‌صورت عمومی و با فیلتر دسته، جستجو، مرتب‌سازی و صفحه‌بندی از مسیر محصولات برگردانده می‌شوند. مدیریت محصولات فقط برای نقش admin فعال است.",
        ],
        endpoints: [
          { method: "GET", path: "/api/products", title: "فهرست محصولات", text: "پشتیبانی از پارامترهای cat، q، sort، page و pageSize." },
          { method: "GET", path: "/api/products/{id}", title: "جزئیات محصول", text: "فقط محصولات منتشرشده برای عموم قابل مشاهده‌اند." },
          { method: "GET", path: "/api/admin/products", title: "مدیریت محصولات", text: "نیازمند نشست مدیر؛ ایجاد، ویرایش و حذف از همین مسیرها." },
        ],
      },
      {
        id: "orders",
        icon: ListChecks,
        title: "سفارش‌ها",
        paragraphs: [
          "ثبت سفارش نیازمند ورود است. قیمت‌ها از پایگاه‌داده محاسبه می‌شوند، آیتم‌های تکراری ادغام می‌شوند و با ارسال idempotencyKey از ثبت سفارش تکراری در تلاش مجدد جلوگیری می‌شود.",
        ],
        endpoints: [
          { method: "POST", path: "/api/orders", title: "ثبت سفارش", text: "بدنه: items[{productId, quantity}]، notes اختیاری و idempotencyKey اختیاری." },
          { method: "GET", path: "/api/orders", title: "سفارش‌های من", text: "نیازمند ورود؛ سفارش‌های کاربر جاری را برمی‌گرداند." },
          { method: "GET", path: "/api/orders/{id}", title: "جزئیات سفارش", text: "نیازمند ورود و مالکیت سفارش (یا نقش مدیر)." },
          { method: "POST", path: "/api/orders/{id}/cancel", title: "لغو سفارش", text: "فقط برای سفارش متعلق به کاربر و در وضعیت در انتظار پرداخت." },
        ],
        code: `curl -X POST /api/orders \\
  -H "Content-Type: application/json" \\
  -d '{"items":[{"productId":"telegram-shop-bot","quantity":1}],"idempotencyKey":"my-key-001"}'`,
      },
      {
        id: "payment",
        icon: CreditCard,
        title: "پرداخت (غیرفعال)",
        paragraphs: [
          "طبق تنظیمات فعلی (PAYMENT_PROVIDER=disabled) هیچ درگاه پرداختی فعال نیست و هیچ مسیر عمومی سفارشی را «پرداخت‌شده» علامت نمی‌زند. تلاش برای شروع پرداخت با کد PAYMENT_DISABLED و وضعیت ۵۰۳ پاسخ می‌دهد و هیچ تراکنشی ثبت نمی‌شود.",
          "پس از پیکربندی درگاه واقعی، تلاش‌های پرداخت در payment_intents ثبت می‌شوند و فقط webhook امضاشده می‌تواند وضعیت را به paid تغییر دهد.",
        ],
        endpoints: [
          { method: "GET", path: "/api/orders/{id}/payment", title: "وضعیت درگاه", text: "وضعیت فعال/غیرفعال درگاه و آخرین تلاش پرداخت سفارش." },
          { method: "POST", path: "/api/orders/{id}/payment", title: "شروع پرداخت", text: "تا فعال‌شدن درگاه، ۵۰۳ با کد PAYMENT_DISABLED برمی‌گرداند." },
          { method: "POST", path: "/api/payments/webhook/{provider}", title: "webhook درگاه", text: "در حالت غیرفعال رد می‌شود؛ برای درگاه فعال با امضای معتبر پردازش می‌شود." },
        ],
        note: { tone: "warn", text: "هیچ مسیر عمومی وجود ندارد که بدون تأیید واقعی درگاه، سفارش را پرداخت‌شده کند." },
      },
      {
        id: "tracking",
        icon: PackageSearch,
        title: "پیگیری سفارش",
        paragraphs: [
          "پیگیری عمومی بدون نیاز به ورود انجام می‌شود، اما شماره سفارش باید با ایمیل یا موبایل ثبت‌شده روی همان سفارش تطابق داشته باشد. پاسخ فقط شامل وضعیت، اقلام و مبالغ است و اطلاعات تماس را برنمی‌گرداند.",
        ],
        endpoints: [
          { method: "POST", path: "/api/orders/track", title: "پیگیری عمومی", text: "بدنه: orderNumber و contact؛ محدودیت ۲۰ درخواست در ۵ دقیقه برای هر IP." },
        ],
        code: `curl -X POST /api/orders/track \\
  -H "Content-Type: application/json" \\
  -d '{"orderNumber":"KD-001001","contact":"you@example.com"}'`,
      },
      {
        id: "deliverables",
        icon: ShieldCheck,
        title: "تحویل، لایسنس و صورتحساب",
        paragraphs: [
          "موارد تحویل هر سفارش (فایل، کلید لایسنس یا توضیح سرویس) در جدول deliverables نگهداری می‌شوند. دانلود فایل فقط با لینک امضاشده و موقت از مسیر اختصاصی انجام می‌شود و صاحب سفارش باید وارد حساب شده باشد.",
          "پیش‌فاکتور و رسید پرداخت در صفحه سفارش قابل مشاهده و چاپ هستند؛ تا زمانی که سفارش پرداخت نشود، سند به‌عنوان پیش‌فاکتور صادر می‌شود.",
        ],
        endpoints: [
          { method: "GET", path: "/api/orders/{id}/deliverables", title: "موارد تحویل", text: "نیازمند ورود و مالکیت سفارش." },
          { method: "GET", path: "/api/deliverables/{id}/download", title: "دانلود فایل", text: "لینک موقت امضاشده؛ برای سفارش پرداخت‌شده/تحویل‌شده." },
        ],
      },
      {
        id: "ai",
        icon: BrainCircuit,
        title: "هوش مصنوعی",
        paragraphs: [
          "کاتالوگ مدل‌ها سمت سرور از سرویس‌های پیکربندی‌شده (FreeAI و OpenCode Inference) خوانده می‌شود و کلیدها هرگز به مرورگر نمی‌روند. مسیر گفتگو ابتدا مدل درخواستی را امتحان می‌کند و در صورت خطا (سهمیه، اعتبار یا قطعی) به مدل‌های رایگان در دسترس سوییچ می‌کند.",
          "اگر هیچ مدلی پاسخ ندهد، پاسخ خطای واقعی (۴۲۹ برای اتمام سهمیه، ۵۰۴ برای تایم‌اوت یا ۵۰۳ برای عدم دسترسی) برمی‌گردد و هیچ پاسخ ساختگی تولید نمی‌شود.",
        ],
        endpoints: [
          { method: "GET", path: "/api/ai/models", title: "کاتالوگ مدل‌ها", text: "مدل‌ها، وضعیت ارائه‌دهنده‌ها و مدل پیش‌فرض رایگان؛ با کش کوتاه‌مدت سمت سرور." },
          { method: "POST", path: "/api/ai/chat", title: "گفتگو", text: "بدنه: model، messages[{role, content}]، temperature و maxTokens اختیاری؛ محدودیت ۲۰ درخواست در ۵ دقیقه." },
        ],
        code: `curl -X POST /api/ai/chat \\
  -H "Content-Type: application/json" \\
  -d '{"model":"auto/chat:free","messages":[{"role":"user","content":"سلام"}]}'`,
      },
      {
        id: "whois",
        icon: Sparkles,
        title: "Whois (myip.ms)",
        paragraphs: [
          "درخواست Whois با کلید و امضای myip.ms فقط سمت سرور ساخته می‌شود. نتیجه کوتاه‌مدت کش می‌شود و محدودیت نرخ دارد. در صورت پیکربندی‌نشدن کلید، خطای صریح ۵۰۳ برگردانده می‌شود.",
        ],
        endpoints: [
          { method: "GET", path: "/api/integrations/myip-ms/whois?target=example.com", title: "Whois دامنه یا IP", text: "target می‌تواند دامنه یا آدرس IP باشد؛ خروجی JSON شامل داده و وضعیت کش." },
        ],
      },
      {
        id: "sellers",
        icon: Store,
        title: "فروشندگان",
        paragraphs: [
          "فهرست عمومی فروشندگان تأییدشده از پروفایل‌های واقعی پایگاه‌داده خوانده می‌شود. کاربر واردشده می‌تواند درخواست فروشندگی ثبت کند؛ درخواست‌ها در پنل مدیریت بررسی و تأیید یا رد می‌شوند. تأیید درخواست نقش seller را به حساب اضافه می‌کند.",
        ],
        endpoints: [
          { method: "GET", path: "/api/sellers", title: "فهرست فروشندگان", text: "فقط پروفایل‌های تأییدشده همراه با تعداد محصولات منتشرشده." },
          { method: "GET", path: "/api/seller/applications", title: "درخواست‌های من", text: "نیازمند ورود؛ وضعیت درخواست‌های فروشندگی کاربر." },
          { method: "POST", path: "/api/seller/applications", title: "ثبت درخواست", text: "نیازمند ورود؛ نام فروشگاه، توضیح، وب‌سایت و تلفن اختیاری." },
          { method: "GET", path: "/api/admin/seller-applications", title: "بررسی درخواست‌ها", text: "نیازمند نقش مدیر؛ فیلتر بر اساس وضعیت." },
          { method: "PATCH", path: "/api/admin/seller-applications/{id}", title: "تأیید یا رد", text: "نیازمند نقش مدیر؛ action برابر approve یا reject و یادداشت اختیاری." },
        ],
      },
    ],
  },
  en: {
    eyebrow: "Kodra docs",
    title: "Store & API technical guide",
    lead: "The real API routes, authentication model, honest payment status and notes for the AI tools. All routes are served by this application.",
    nav: "Contents",
    sections: [
      {
        id: "overview",
        icon: BookOpen,
        title: "Quick start",
        paragraphs: [
          "Kodra is a digital products marketplace (scripts, bots, WordPress themes, APIs and automation). Products are read from the database and orders receive a unique KD-xxxxxx number.",
          "Authentication uses an HttpOnly session cookie; mutating requests must carry a same-origin Origin header and JSON bodies are read with a real byte limit.",
        ],
        steps: [
          "Create an account or sign in (POST /api/auth/register or /api/auth/login).",
          "Fetch published products from GET /api/products.",
          "Place an order with POST /api/orders (the payment gateway is still disabled).",
          "Use GET /api/ai/models and POST /api/ai/chat for AI chat.",
        ],
      },
      {
        id: "auth",
        icon: KeyRound,
        title: "Authentication & sessions",
        paragraphs: [
          "Sessions use the kodra_session cookie with a hashed token stored in the database. Passwords require at least 8 characters and mobile numbers normalize to 09xxxxxxxxx.",
        ],
        endpoints: [
          { method: "POST", path: "/api/auth/register", title: "Sign up", text: "Name, email, mobile, password and terms; IP rate limited." },
          { method: "POST", path: "/api/auth/login", title: "Sign in", text: "Email or mobile; temporarily limited after 10 failed attempts." },
          { method: "POST", path: "/api/auth/logout", title: "Sign out", text: "Invalidates the current session." },
          { method: "GET", path: "/api/auth/me", title: "Current user", text: "Returns the signed-in user." },
        ],
      },
      {
        id: "products",
        icon: Package,
        title: "Products",
        paragraphs: [
          "Published products are public with category, search, sort and pagination filters. Product management is admin-only.",
        ],
        endpoints: [
          { method: "GET", path: "/api/products", title: "List products", text: "Supports cat, q, sort, page and pageSize parameters." },
          { method: "GET", path: "/api/products/{id}", title: "Product detail", text: "Only published products are publicly visible." },
          { method: "GET", path: "/api/admin/products", title: "Manage products", text: "Requires an admin session; create, update and delete via these routes." },
        ],
      },
      {
        id: "orders",
        icon: ListChecks,
        title: "Orders",
        paragraphs: [
          "Placing an order requires sign-in. Prices come from the database, duplicate items are merged, and an optional idempotencyKey prevents duplicate orders on retries.",
        ],
        endpoints: [
          { method: "POST", path: "/api/orders", title: "Create order", text: "Body: items[{productId, quantity}], optional notes and idempotencyKey." },
          { method: "GET", path: "/api/orders", title: "My orders", text: "Requires sign-in; returns the current user’s orders." },
          { method: "GET", path: "/api/orders/{id}", title: "Order detail", text: "Requires sign-in and ownership (or admin role)." },
          { method: "POST", path: "/api/orders/{id}/cancel", title: "Cancel order", text: "Only for the owner while the order is awaiting payment." },
        ],
        code: `curl -X POST /api/orders \\
  -H "Content-Type: application/json" \\
  -d '{"items":[{"productId":"telegram-shop-bot","quantity":1}],"idempotencyKey":"my-key-001"}'`,
      },
      {
        id: "payment",
        icon: CreditCard,
        title: "Payment (disabled)",
        paragraphs: [
          "With PAYMENT_PROVIDER=disabled no gateway is active and no public route marks an order as paid. Starting a payment returns 503 with code PAYMENT_DISABLED and records no transaction.",
          "Once a real gateway is configured, payment attempts are stored in payment_intents and only a signed webhook can move an order to paid.",
        ],
        endpoints: [
          { method: "GET", path: "/api/orders/{id}/payment", title: "Gateway status", text: "Gateway availability and the order’s latest payment attempt." },
          { method: "POST", path: "/api/orders/{id}/payment", title: "Start payment", text: "Returns 503 PAYMENT_DISABLED until a gateway is enabled." },
          { method: "POST", path: "/api/payments/webhook/{provider}", title: "Gateway webhook", text: "Rejected while disabled; processed with signature verification when enabled." },
        ],
        note: { tone: "warn", text: "No public route can mark an order as paid without real gateway confirmation." },
      },
      {
        id: "tracking",
        icon: PackageSearch,
        title: "Order tracking",
        paragraphs: [
          "Public tracking requires no sign-in, but the order number must match the email or mobile recorded on that order. The response contains only status, items and totals — never contact details.",
        ],
        endpoints: [
          { method: "POST", path: "/api/orders/track", title: "Public tracking", text: "Body: orderNumber and contact; limited to 20 requests per 5 minutes per IP." },
        ],
        code: `curl -X POST /api/orders/track \\
  -H "Content-Type: application/json" \\
  -d '{"orderNumber":"KD-001001","contact":"you@example.com"}'`,
      },
      {
        id: "deliverables",
        icon: ShieldCheck,
        title: "Deliverables, licenses & invoices",
        paragraphs: [
          "Order deliverables (file, license key or service note) are stored in the deliverables table. File downloads use temporary signed links and require the order owner to be signed in.",
          "Proforma invoices and payment receipts are viewable and printable from the order page; unpaid orders are issued as proforma documents.",
        ],
        endpoints: [
          { method: "GET", path: "/api/orders/{id}/deliverables", title: "Deliverables", text: "Requires sign-in and order ownership." },
          { method: "GET", path: "/api/deliverables/{id}/download", title: "Download file", text: "Temporary signed URL; for paid/delivered items." },
        ],
      },
      {
        id: "ai",
        icon: BrainCircuit,
        title: "AI",
        paragraphs: [
          "The model catalog is fetched server-side from configured providers (FreeAI and OpenCode Inference) and keys never reach the browser. Chat first tries the requested model and falls back to available free models on quota, credit or availability errors.",
          "If no model answers, the real error is returned (429 quota, 504 timeout or 503 unavailable) — no fake reply is generated.",
        ],
        endpoints: [
          { method: "GET", path: "/api/ai/models", title: "Model catalog", text: "Models, provider status and the default free model; short server cache." },
          { method: "POST", path: "/api/ai/chat", title: "Chat", text: "Body: model, messages[{role, content}], optional temperature and maxTokens; 20 requests per 5 minutes." },
        ],
        code: `curl -X POST /api/ai/chat \\
  -H "Content-Type: application/json" \\
  -d '{"model":"auto/chat:free","messages":[{"role":"user","content":"Hello"}]}'`,
      },
      {
        id: "whois",
        icon: Sparkles,
        title: "Whois (myip.ms)",
        paragraphs: [
          "Whois requests are signed with the myip.ms key server-side only. Results are cached briefly and rate limited. If the key is missing, an explicit 503 is returned.",
        ],
        endpoints: [
          { method: "GET", path: "/api/integrations/myip-ms/whois?target=example.com", title: "Domain or IP Whois", text: "target can be a domain or IP; JSON payload with data and cache metadata." },
        ],
      },
      {
        id: "sellers",
        icon: Store,
        title: "Sellers",
        paragraphs: [
          "The public seller directory reads approved profiles from the database. Signed-in users can submit a seller application, which admins review and approve or reject. Approval adds the seller role to the account.",
        ],
        endpoints: [
          { method: "GET", path: "/api/sellers", title: "Seller directory", text: "Approved profiles only, with published product counts." },
          { method: "GET", path: "/api/seller/applications", title: "My applications", text: "Requires sign-in; the user’s seller applications and statuses." },
          { method: "POST", path: "/api/seller/applications", title: "Apply", text: "Requires sign-in; store name, description, optional website and phone." },
          { method: "GET", path: "/api/admin/seller-applications", title: "Review queue", text: "Admin only; filter by status." },
          { method: "PATCH", path: "/api/admin/seller-applications/{id}", title: "Approve or reject", text: "Admin only; action is approve or reject with an optional note." },
        ],
      },
    ],
  },
};

export function DocsPage() {
  const { lang } = useStore();
  const doc = DOCS[lang];

  return (
    <main className="pg-main" id="main-content">
      <section className="pg-hero">
        <div className="s-container">
          <span className="s-eyebrow">
            <BookOpen size={14} aria-hidden="true" />
            {doc.eyebrow}
          </span>
          <h1 className="pg-title">{doc.title}</h1>
          <p className="pg-lead">{doc.lead}</p>
        </div>
      </section>

      <div className="s-container doc-layout">
        <nav className="doc-nav" aria-label={doc.nav}>
          {doc.sections.map((section) => (
            <a key={section.id} href={`#doc-${section.id}`}>
              {section.title}
            </a>
          ))}
        </nav>

        <div className="doc-content">
          {doc.sections.map((section) => {
            const Icon = section.icon;
            return (
              <section key={section.id} id={`doc-${section.id}`} className="doc-block">
                <h2>
                  <Icon size={18} aria-hidden="true" />
                  {section.title}
                </h2>
                {section.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                {section.steps && (
                  <ol className="doc-steps">
                    {section.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                )}
                {section.endpoints && (
                  <div className="doc-endpoints">
                    {section.endpoints.map((endpoint) => (
                      <div key={`${endpoint.method}-${endpoint.path}`} className="doc-endpoint">
                        <code>
                          {endpoint.method} {endpoint.path}
                        </code>
                        <div>
                          <strong>{endpoint.title}</strong>
                          <p>{endpoint.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {section.code && (
                  <pre className="doc-code" dir="ltr">
                    <code>{section.code}</code>
                  </pre>
                )}
                {section.note && (
                  <div className={`pg-callout pg-callout--${section.note.tone}`}>
                    <ShieldCheck size={17} aria-hidden="true" />
                    <p>{section.note.text}</p>
                  </div>
                )}
              </section>
            );
          })}
          <p className="pg-section-sub">
            {lang === "fa" ? (
              <>
                برای راهنمای خرید و پرسش‌های رایج به{" "}
                <Link href="/faq" className="pg-link">
                  پرسش‌های متداول
                </Link>{" "}
                و{" "}
                <Link href="/support" className="pg-link">
                  پشتیبانی
                </Link>{" "}
                سر بزنید.
              </>
            ) : (
              <>
                For shopping help and common questions visit the{" "}
                <Link href="/faq" className="pg-link">
                  FAQ
                </Link>{" "}
                and{" "}
                <Link href="/support" className="pg-link">
                  support
                </Link>{" "}
                pages.
              </>
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
