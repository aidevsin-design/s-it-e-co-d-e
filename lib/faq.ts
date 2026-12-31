import type { LocalizedText } from "./types";

const both = (fa: string, en: string): LocalizedText => ({ fa, en });

export type FaqEntry = {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
};

export type FaqGroup = {
  id: string;
  title: LocalizedText;
  entries: FaqEntry[];
};

/**
 * محتوای مشترک پرسش‌های متداول (صفحه /faq و لینک‌های پشتیبانی).
 * همهٔ توضیحات با وضعیت واقعی فروشگاه هم‌خوان است: پرداخت آنلاین هنوز غیرفعال است،
 * دستیار هوش مصنوعی و Whois واقعی‌اند و ابزارهای تصویری/MCP پیش‌نمایش‌اند.
 */
export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: "orders",
    title: both("خرید، سفارش و پرداخت", "Orders & payment"),
    entries: [
      {
        id: "how-to-buy",
        question: both("چطور در کُدرا خرید کنم؟", "How do I buy on Kodra?"),
        answer: both(
          "محصول موردنظر را به سبد خرید اضافه کنید، وارد حساب کاربری شوید و سفارش را ثبت کنید. تا زمان فعال‌شدن درگاه پرداخت، سفارش در وضعیت «در انتظار پرداخت» ثبت می‌شود و هیچ مبلغی از حساب شما کسر نمی‌شود.",
          "Add the product to your cart, sign in, and place the order. Until the payment gateway is enabled, the order is recorded as “awaiting payment” and no money is charged.",
        ),
      },
      {
        id: "payment-status",
        question: both("آیا پرداخت آنلاین فعال است؟", "Is online payment enabled?"),
        answer: both(
          "در حال حاضر درگاه پرداخت غیرفعال است و هیچ تراکنشی انجام نمی‌شود. پس از فعال‌شدن درگاه، دکمه پرداخت در صفحه هر سفارش در دسترس قرار می‌گیرد و رسید پرداخت نیز صادر می‌شود.",
          "The payment gateway is currently disabled and no transaction is processed. Once it is enabled, a pay button appears on each order page and a payment receipt is issued.",
        ),
      },
      {
        id: "track-order",
        question: both("چطور سفارشم را پیگیری کنم؟", "How can I track my order?"),
        answer: both(
          "از صفحه «پیگیری سفارش» شماره سفارش (مثل KD-001001) را همراه با ایمیل یا شماره موبایل ثبت‌شده وارد کنید. اگر وارد حساب شده باشید، همهٔ سفارش‌ها در صفحه «سفارش‌های من» قابل مشاهده است.",
          "Use the “Order tracking” page with your order number (e.g. KD-001001) and the email or mobile number recorded on the order. When signed in, all orders are listed under “My orders”.",
        ),
      },
      {
        id: "cancel-order",
        question: both("اگر سفارش اشتباهی ثبت کنم چه؟", "What if I place a wrong order?"),
        answer: both(
          "تا زمانی که سفارش پرداخت نشده باشد، می‌توانید آن را از صفحه جزئیات سفارش لغو کنید. پس از لغو، سفارش قابل پرداخت نیست و برای خرید باید سفارش جدیدی ثبت کنید.",
          "As long as the order has not been paid, you can cancel it from the order details page. A cancelled order can no longer be paid; place a new order instead.",
        ),
      },
    ],
  },
  {
    id: "delivery",
    title: both("تحویل، لایسنس و پشتیبانی", "Delivery, licenses & support"),
    entries: [
      {
        id: "delivery",
        question: both("تحویل محصولات چگونه انجام می‌شود؟", "How are products delivered?"),
        answer: both(
          "برای هر قلم سفارش، موارد تحویل (فایل دانلودی، کلید لایسنس یا توضیح سرویس) پس از پرداخت موفق در بخش «تحویل و دانلود» صفحه سفارش آماده می‌شود. وضعیت هر مورد به‌صورت شفاف نمایش داده می‌شود.",
          "For each order item, deliverables (downloadable file, license key or service note) are prepared in the order’s “Delivery & downloads” section after successful payment. Each item’s status is shown honestly.",
        ),
      },
      {
        id: "updates",
        question: both("آپدیت‌ها تا چه زمانی دریافت می‌شوند؟", "How long do updates last?"),
        answer: both(
          "آپدیت‌های نسخه اصلی برای خریداران همان محصول رایگان است. نسخه جدید در حساب کاربری نمایش داده می‌شود و برای محصولات دارای API آپدیت، نصب یک‌کلیکی هم فعال است.",
          "Updates of the major version are free for buyers of that product. New versions appear in your account, and update-ready products support one-click updates.",
        ),
      },
      {
        id: "support",
        question: both("چطور با پشتیبانی تماس بگیرم؟", "How do I contact support?"),
        answer: both(
          "از صفحه «پشتیبانی» شماره تماس، ایمیل و ساعات پاسخ‌گویی را می‌بینید. پیش از تماس، اگر پرسش شما درباره سفارش است شماره سفارش را آماده داشته باشید تا سریع‌تر راهنمایی شوید.",
          "The “Support” page lists phone, email and support hours. If your question is about an order, keep the order number ready so we can help faster.",
        ),
      },
    ],
  },
  {
    id: "sellers",
    title: both("فروشندگان", "Sellers"),
    entries: [
      {
        id: "become-seller",
        question: both("چطور فروشنده کُدرا شوم؟", "How do I become a Kodra seller?"),
        answer: both(
          "از صفحه «فروشندگان» روی «شروع فروش» بزنید و فرم درخواست فروشندگی را پر کنید. درخواست شما در پنل مدیریت بررسی می‌شود و پس از تأیید، پروفایل فروشنده شما در فهرست فروشندگان منتشر می‌شود.",
          "Open the “Sellers” page, choose “Start selling” and fill in the seller application form. Your request is reviewed in the admin panel; once approved, your seller profile is published in the seller directory.",
        ),
      },
      {
        id: "seller-status",
        question: both("وضعیت درخواست فروشندگی را از کجا ببینم؟", "Where can I see my seller application status?"),
        answer: both(
          "در همان صفحه «شروع فروش» وضعیت آخرین درخواست (در انتظار بررسی، تأییدشده یا ردشده به همراه یادداشت بررسی) نمایش داده می‌شود. اگر درخواست رد شود، می‌توانید درخواست جدید ثبت کنید.",
          "The “Start selling” page shows the status of your latest application (pending, approved, or rejected with a review note). If rejected, you can submit a new application.",
        ),
      },
    ],
  },
  {
    id: "tools",
    title: both("ابزارها و هوش مصنوعی", "Tools & AI"),
    entries: [
      {
        id: "ai-chat",
        question: both("دستیار هوش مصنوعی واقعاً کار می‌کند؟", "Does the AI assistant really work?"),
        answer: both(
          "بله. پاسخ‌ها به‌صورت زنده از مدل‌های رایگان در دسترس سرور از مسیر /api/ai/chat گرفته می‌شوند و اگر مدل انتخابی در دسترس نباشد، سرور به‌صورت خودکار مدل رایگان جایگزین را امتحان می‌کند. اگر هیچ مدلی پاسخ ندهد، خطای واقعی نمایش داده می‌شود و هیچ پاسخ ساختگی تولید نمی‌شود.",
          "Yes. Replies come live from the free models available to the server via /api/ai/chat; if your selected model is unavailable, the server automatically tries a free fallback model. If no model answers, the real error is shown — no fake reply is generated.",
        ),
      },
      {
        id: "ai-privacy",
        question: both("آیا گفتگوهای هوش مصنوعی ذخیره می‌شوند؟", "Are AI conversations stored?"),
        answer: both(
          "خیر؛ تاریخچه گفتگو فقط در همان مرورگر شما نگه داشته می‌شود و روی سرور ذخیره نمی‌شود. برای جلوگیری از سوءاستفاده، محدودیت ۲۰ درخواست در هر ۵ دقیقه برای هر IP اعمال می‌شود.",
          "No. The chat history stays only in your browser and is not stored on the server. To prevent abuse, a limit of 20 requests per 5 minutes per IP applies.",
        ),
      },
      {
        id: "whois",
        question: both("ابزار Whois چگونه کار می‌کند؟", "How does the Whois tool work?"),
        answer: both(
          "درخواست Whois سمت سرور و با امضای کلید myip.ms ارسال می‌شود؛ کلید و امضا هرگز به مرورگر نمی‌آیند. اگر سرویس پیکربندی نشده باشد، خطای صریح نمایش داده می‌شود و خروجی ساختگی برنمی‌گردد.",
          "Whois requests are signed and sent server-side using the myip.ms key; neither key nor signature ever reaches the browser. If the service is not configured, an explicit error is shown and no fake result is returned.",
        ),
      },
      {
        id: "preview-tools",
        question: both("ابزارهای تصویری و MCP چه زمانی فعال می‌شوند؟", "When will image tools and MCP connectors be enabled?"),
        answer: both(
          "ابزارهای تصویری و کتابخانه اتصال‌ها/MCP فعلاً پیش‌نمایش رابط هستند و هیچ خروجی یا اتصال ساختگی ایجاد نمی‌کنند. این بخش‌ها پس از اتصال سرویس واقعی فعال می‌شوند.",
          "Image tools and the MCP connector library are currently UI previews and never produce fake output or connections. They will be enabled once a real backend service is integrated.",
        ),
      },
    ],
  },
];
