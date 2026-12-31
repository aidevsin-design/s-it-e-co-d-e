# کُدرا — فروشگاه دیجیتال با هدر پیشرفته (Next.js 16 + PostgreSQL)

پروژه به یک فروشگاه واقعی با احراز هویت امن، کنترل دسترسی سمت سرور، پایگاه‌داده PostgreSQL، پنل مدیریت محصولات و مدیریت سفارش‌ها، چت هوش مصنوعی زنده، صفحات عمومی (پیگیری سفارش، سوالات متداول، پشتیبانی، مستندات، فروشندگان) و گردش کار درخواست/تأیید فروشندگی ارتقا یافته است؛ هدر، مگا‌منو، پیش‌نمایش زنده، زبان/تم/واحد پول، سبد خرید و علاقه‌مندی‌های قبلی حفظ شده‌اند.

## اجرا در توسعه

```powershell
npm.cmd install
npm.cmd run dev
```

- سایت: `http://localhost:3000`
- ورود / ثبت‌نام: `http://localhost:3000/login`
- فروشگاه: `http://localhost:3000/products`
- سفارش‌های من: `http://localhost:3000/orders` (نیازمند ورود)
- جزئیات سفارش: `http://localhost:3000/orders/[id]` (نیازمند ورود؛ فقط صاحب سفارش؛ شامل پنل وضعیت پرداخت صادقانه و لغو سفارش در انتظار پرداخت)
- صورتحساب سفارش: `http://localhost:3000/orders/[id]/invoice` (نیازمند ورود؛ فقط صاحب سفارش یا مدیر؛ پیش‌فاکتور یا رسید پرداخت قابل چاپ)
- ابزارها: `http://localhost:3000/tools` (عمومی؛ فضای کاری ابزارها با گفتگوی زنده متصل به `/api/ai/chat`، پیش‌نمایش شفاف برای ابزارهای تصویری/MCP، کاتالوگ ابزارها و کتابخانه اتصال‌ها/MCP)
- دستیار هوش مصنوعی: `http://localhost:3000/ai` (عمومی؛ چت زنده با مدل‌های رایگان FreeAI و OpenCode و جایگزینی خودکار مدل)
- پیگیری سفارش: `http://localhost:3000/order-tracking` (عمومی؛ شماره سفارش + ایمیل/موبایل ثبت‌شده روی همان سفارش)
- سوالات متداول: `http://localhost:3000/faq` · پشتیبانی: `http://localhost:3000/support` · مستندات: `http://localhost:3000/docs`
- فروشندگان: `http://localhost:3000/sellers` · درخواست فروشندگی: `http://localhost:3000/seller/onboarding` (نیازمند ورود؛ وضعیت درخواست و ارسال درخواست تازه)
- تایپوگرافی: `http://localhost:3000/typography` (انتخاب فونت سایت از میان ۱۶ فونت `public/fonts`)
- داشبورد مدیریت: `http://localhost:3000/admin` (فقط نقش `admin`)
- ویرایشگر هدر: `http://localhost:3000/admin/header` (فقط نقش `admin`)
- مدیریت محصولات: `http://localhost:3000/admin/products` (فقط نقش `admin`)
- مدیریت سفارش‌ها: `http://localhost:3000/admin/orders` (فقط نقش `admin`)
- مدیریت درخواست‌های فروشندگی: `http://localhost:3000/admin/sellers` (فقط نقش `admin`؛ تأیید یا رد درخواست‌ها)

بدون تنظیم `DATABASE_URL`، پروژه به‌صورت خودکار از **PGlite** (نسخه تعبیه‌شده PostgreSQL) با ذخیره‌سازی در `.data/pglite` استفاده می‌کند؛ بنابراین در توسعه به نصب جداگانه PostgreSQL نیاز نیست. در بار اول migrationها اجرا و داده اولیه کاشته می‌شود.

### اتصال به PostgreSQL واقعی

```powershell
# .env.local
DATABASE_URL=postgresql://kodra:password@localhost:5432/kodra
DB_DRIVER=pg
DATABASE_SSL=false
COOKIE_SECURE=true   # در production پشت HTTPS
```

سپس:

```powershell
npm.cmd run db:seed     # migration + کاشت داده اولیه (idempotent)
npm.cmd run db:migrate  # فقط اجرای migrationها
npm.cmd run build
npm.cmd run start
```

نمونه کامل متغیرهای محیطی در `.env.example` آمده است. در `production` کاشت داده خودکار انجام نمی‌شود و برای اجرای `db:seed` باید `SEED_ADMIN_PASSWORD`، `SEED_SELLER_PASSWORD` و `SEED_BUYER_PASSWORD` (حداقل ۸ کاراکتر) و در صورت نیاز `SEED_*_EMAIL` را تنظیم کنید.

## حساب‌های نمونه (فقط محیط توسعه)

| نقش | ایمیل | موبایل | رمز (توسعه) |
| --- | --- | --- | --- |
| مدیر + فروشنده | `negar@kodra.ir` | `09120001122` | `KodraAdmin!1405` |
| فروشنده VIP | `arash@devstudio.ir` | `09192228844` | `KodraSeller!1405` |
| خریدار | `sara.mohammadi@example.com` | `09123456789` | `KodraBuyer!1405` |

> در محیط production رمزهای بالا پذیرفته نمی‌شوند و مقدارها فقط از متغیرهای محیطی `SEED_*_PASSWORD` خوانده می‌شوند.

## مرحله صفر — ایمن‌سازی (انجام‌شده)

- **احراز هویت واقعی**: ثبت‌نام، ورود با ایمیل یا شماره موبایل، خروج، `/api/auth/me`; رمزها با `scrypt` + نمک تصادفی + `timingSafeEqual` هش می‌شوند (حداقل ۸ کاراکتر).
- **نشست امن**: توکن تصادفی ۳۲ بایتی در کوکی `kodra_session` با `HttpOnly`، `SameSite=Lax`، `Secure` در HTTPS و `Path=/`; در دیتابیس فقط هش SHA-256 توکن ذخیره می‌شود. TTL پیش‌فرض ۲۴ ساعت و با «مرا به خاطر بسپار» ۳۰ روز است. خروج، ردیف نشست را حذف می‌کند.
- **محدودیت تلاش ناموفق**: پس از ۱۰ ورود ناموفق در ۱۵ دقیقه بر اساس `audit_logs`، پاسخ 429 برگردانده می‌شود.
- **RBAC سمت سرور**: `/admin`، `/admin/products` و `/admin/orders` با layout محافظت‌شده، صفحات `/orders*` با بررسی کاربر واردشده، و APIهای مدیریتی با `requireAdmin`؛ نقش‌ها از دیتابیس خوانده می‌شوند نه کلاینت.
- **محافظت `PUT /api/header-config`**: فقط مدیر (۴۰۱/۴۰۳)، بررسی Origin/JSON Content-Type، سقف واقعی ۶۰۰KB بدنه، کنترل تعارض خوش‌بینانه با `meta.updatedAt` (پاسخ ۴۰۹) و ثبت Audit Log.
- **اعتبارسنجی ورودی**: همه ورودی‌های API با Zod (`loginSchema`، `signupSchema`، `productCreateSchema`، `productUpdateSchema`، `orderCreateSchema`، `orderCancelSchema`) اعتبارسنجی می‌شوند؛ `readJsonBody` بدنه را به‌صورت استریم با سقف واقعی بایت و UTF-8 سخت‌گیرانه می‌خواند و `readRawBody` برای webhookها همان بدنه خام را بدون تغییر و با سقف ۶۴KB برمی‌گرداند.
- **اعتبارسنجی لینک‌ها**: `sanitizeHref`/`safeHref` فقط مسیر نسبی `/...`، `#...`، `?...`، `http(s)`، `mailto` و `tel` را می‌پذیرد و `javascript:`، `data:`، `vbscript:`، `//...`، `\` و کاراکترهای کنترلی را در `normalizeHeaderConfig` حذف می‌کند.
- **Audit Log**: ورود/خروج/ثبت‌نام، ورود ناموفق، تغییرات هدر و محصولات و رویدادهای سفارش (`order.create`، `order.cancel`)، پرداخت (`payment.intent_created`، `payment.paid`، `payment.failed`، `payment.cancelled`)، تحویل (`deliverable.attach`، `deliverable.upload`، `deliverable.revoke`، `deliverable.download`) و فروشندگی (`seller.application_submitted`، `seller.application_approved`، `seller.application_rejected`) در جدول `audit_logs` ثبت می‌شود.
- **پشتیبان‌گیری هدر**: قبل از هر نوشتن، نسخه پشتیبان زمان‌دار در `data/backups/` ساخته می‌شود (حداکثر ۲۰ نسخه)، نوشتن با صف + فایل موقت + `rename` اتمیک انجام می‌شود.
- **CSRF**: بررسی `Origin` در همه متدهای تغییردهنده + `Content-Type: application/json` و `credentials: "same-origin"` در فراخوانی‌های کلاینت.

## مرحله یک — فروشگاه واقعی (انجام‌شده)

- **پایگاه‌داده**: لایه `lib/db` با درایور دوگانه `pg` (وقتی `DATABASE_URL` هست) و `@electric-sql/pglite` (پیش‌فرض توسعه/تست). جدول‌ها: `users`, `sessions`, `seller_profiles`, `seller_applications`, `categories`, `products`, `orders`, `order_items`, `payment_intents`, `payment_events`, `deliverables`, `audit_logs` با ایندکس‌ها و migration نسخه‌دار (`lib/db/migrations.ts` شامل `0001_phase0_phase1_core` تا `0006_seller_applications`).
- **کاتالوگ واقعی**: محصولات و دسته‌بندی‌ها از دیتابیس خوانده می‌شوند و از طریق `RootLayout`/`StoreProvider` در دسترس کلاینت‌اند؛ فقط محصولات `published` در فروشگاه نمایش داده می‌شوند.
- **صفحات عمومی**:
  - `/products` — جستجو (`q`)، دسته‌بندی (`cat`)، مرتب‌سازی (`sort`: featured, newest, popular, rating, price-asc, price-desc)، محدوده قیمت (`min`/`max`) و صفحه‌بندی (`page`) با `pageSize=12`
  - `/products/[id]` — صفحه جزئیات محصول با قیمت/تخفیف، نسخه، فروشنده، نوع تحویل، ویژگی‌ها، برچسب‌ها، محصولات مرتبط و دکمه‌های سبد/خرید/علاقه‌مندی
  - `/categories/[category]` — آرشیو دسته‌بندی با فیلتر و صفحه‌بندی
  - `/login` — ورود/ثبت‌نام واقعی متصل به API
  - `/ai` — چت هوش مصنوعی زنده با انتخاب مدل: لیست مدل‌ها از `GET /api/ai/models` (کاتالوگ سمت سرور FreeAI/OpenCode با کش ۵ دقیقه‌ای) و وضعیت واقعی هر ارائه‌دهنده؛ `POST /api/ai/chat` با اعتبارسنجی Zod، محدودیت ۲۰ درخواست/۵ دقیقه بر اساس IP و روتینگ هوشمند پاسخ می‌دهد: ابتدا مدل درخواستی، سپس مدل‌های رایگان FreeAI و در نهایت مدل‌های رایگان OpenCode (حداکثر ۴ تلاش). اگر مدل خواسته‌شده در دسترس نبود، پاسخ با `usedFallback`/`resolvedProvider`/`resolvedModel` و پیشنهاد مدل‌ها برمی‌گردد؛ خطاهای ارائه‌دهنده بدون افشای کلید یا پیام خام به کدهای تمیز (`AI_QUOTA_EXCEEDED` 429، `AI_TIMEOUT` 504، `AI_UNAVAILABLE` 503) تبدیل می‌شوند. اگر هیچ ارائه‌دهنده‌ای تنظیم نشده باشد، بنر صادقانه نمایش داده می‌شود و هیچ پاسخ ساختگی تولید نمی‌شود؛ هیچ مسیر عمومی سفارشی را `paid` نمی‌کند
  - `/orders` — تاریخچه سفارش‌های کاربر واردشده (شماره پیگیری، وضعیت، اقلام و مبلغ)؛ کاربر مهمان به `/login?next=/orders` هدایت می‌شود
  - `/orders/[id]` — جزئیات سفارش فقط برای صاحب سفارش (اقلام، مبالغ، یادداشت، پنل «وضعیت پرداخت» صادقانه، لغو سفارش در انتظار پرداخت و لینک صورتحساب)؛ سفارش کاربران دیگر ۴۰۴ برمی‌گرداند؛ دکمه «مشاهده رسید پرداخت» برای سفارش `paid` و «مشاهده پیش‌فاکتور» برای سایر وضعیت‌ها. پنل پرداخت از نمای امن `lib/payments/panel.ts` ساخته می‌شود (فقط `status`/`provider`/`amount`/`currency`/`createdAt`/`paidAt` آخرین تراکنش؛ بدون `redirectUrl`/`failureReason`/`providerReference`/شناسه‌ها). تا وقتی درگاه واقعی فعال نشده، درگاه «غیرفعال» و دکمه «پرداخت آنلاین» با `disabled` نمایش داده می‌شود و هیچ تراکنشی ساخته نمی‌شود؛ در صورت فعال‌شدن adapter، دکمه فقط برای سفارش `pending_payment` فعال می‌شود، `POST /api/orders/[id]/payment` را صدا می‌زند و فقط آدرس `http(s)` معتبر را با `isSafePaymentRedirectUrl` دنبال می‌کند
  - `/orders/[id]/invoice` — صورتحساب قابل چاپ سفارش فقط برای صاحب سفارش یا مدیر (سایر کاربران/مهمان: هدایت به ورود یا ۴۰۴؛ `noindex,nofollow` و `Cache-Control: no-store`). سفارش `paid` «رسید پرداخت» با اطلاعات تراکنش `paid` و بقیه وضعیت‌ها «پیش‌فاکتور» بدون اطلاعات پرداخت هستند؛ چاپ/ذخیره PDF با پنجره چاپ مرورگر (`window.print()`) و استایل `@media print` انجام می‌شود
  - `/tools` — فضای کاری عمومی ابزارها با الهام از سایدبار دستیار هوش مصنوعی: سایدبار با سوییچ «ابزارها/گفتگو»، «گفتگوی جدید»، دسته‌بندی‌ها و بخش «بیشتر»؛ بنر خوش‌آمد «سلام 👋 امروز چطور می‌تونم کمکت کنم؟» همراه پیشنهادهای شروع گفتگو؛ ۳ کارت تصویری («تولید تصویر» با مدل «نوبانانا خودکار»، «بزرگ‌نمایی تصویر»، «حذف پس‌زمینه»)؛ ۴ قالب آماده که متن شروع را در کادر گفتگو قرار می‌دهند؛ و کاتالوگ ۸ ابزار در دسته‌های هوش مصنوعی/تصویر/متن/سایت با جستجو و فیلتر دسته. ابزارهای دارای صفحه/سرویس واقعی (`assistant` → `/ai`، `text-summary` → `/ai?prompt=...`، `tts`، `seo`، `automation`) لینک فعال دارند و ۳ ابزار تصویری برجسته صادقانه با برچسب «به‌زودی» نمایش داده می‌شوند. گفتگوی این صفحه به `POST /api/ai/chat` و `GET /api/ai/models` متصل است: انتخاب مدل، تاریخچهٔ گفتگو در مرورگر، نمایش ارائه‌دهندهٔ پاسخ و اعلان شفاف جایگزینی مدل؛ اگر ارائه‌دهنده‌ای تنظیم نشده باشد یا خطا بدهد، پیام صادقانه نمایش داده می‌شود و هیچ پاسخ ساختگی تولید نمی‌شود. تولید تصویر همچنان پیش‌نمایش است و کلیک روی موارد «به‌زودی» فقط پیام شفاف نشان می‌دهد. در سایدبار بخش «اتصال‌ها و MCP» (شمارنده ۱۵۱) نمای کتابخانه اتصال‌ها را باز می‌کند: ۳ کارت نمونه «اتصال‌های مدیریت‌شده» (ElevenLabs، Miro، Gmail) فقط با برچسب «پیش‌نمایش» و بدون ادعای اتصال، و فهرست ۱۴۸ سرویس/MCP دیگر در ۶ دسته (شامل Google Drive/Sheets/Calendar، Linear، Notion، Stripe، Sentry، Atlassian، Asana و ۱۳۹ مورد دیگر مانند Waystation، Cloudflare Observability، GitLab، Supabase، Hugging Face و Day AI) با جستجوی فارسی/انگلیسی، فیلتر ۵ دسته و برچسب «به‌زودی». **هیچ OAuth، حساب خارجی، کلید API یا اتصال MCP واقعی پیاده نشده است**؛ دکمه‌های «مدیریت (به‌زودی)» و «افزودن» فقط پیام شفاف نشان می‌دهند و برای موارد بدون توضیح در فهرست مرجع، متن خنثی «توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.» نمایش داده می‌شود
  - `/admin` (داشبورد مدیریت، فقط `admin`) — کارت‌های آماری از داده واقعی DB: درآمد سفارش‌های `paid` و تعداد آن‌ها، کل سفارش‌ها و سفارش‌های ۳۰ روز اخیر، تعداد محصولات به تفکیک وضعیت انتشار، تعداد کاربران، نمودار میله‌ای سفارش‌ها به تفکیک وضعیت و جدول ۸ سفارش آخر با نام مشتری و لینک صورتحساب. ویرایشگر هدر از `/admin` به `/admin/header` منتقل شده است
  - `/order-tracking` — پیگیری عمومی سفارش بدون ورود: شماره سفارش (`KD-XXXXXX` یا عدد کوتاه) + ایمیل یا موبایل ثبت‌شده روی همان سفارش؛ `POST /api/orders/track` با محدودیت ۲۰ درخواست/۵ دقیقه بر اساس IP، پاسخ حداقلی (بدون شناسه کاربر/محصول، ایمیل، موبایل یا یادداشت سفارش) و پیام یکسان «پیدا نشد» برای هر عدم تطابق
  - `/faq` — سوالات متداول دوزبانه در ۴ گروه (خرید و پرداخت، سفارش و تحویل، هوش مصنوعی، فروشندگان) از `lib/faq.ts`
  - `/support` — کانال‌های ارتباطی از کانفیگ واقعی سایت، یادآوری صادقانه غیرفعال‌بودن پرداخت و نبود سیستم تیکت (بدون ادعای پشتیبانی زنده)
  - `/docs` — مستندات عمومی دوزبانه APIها (احراز هویت، محصولات، سفارش‌ها، پرداخت غیرفعال، پیگیری سفارش، تحویل‌ها، هوش مصنوعی، Whois، فروشندگان)
  - `/sellers` — فهرست عمومی فروشندگان تأییدشده از پایگاه‌داده (`listApprovedSellers`) همراه با تعداد محصولات منتشرشده، توضیح و وب‌سایت؛ بدون حساب ساختگی و بدون افشای ایمیل/موبایل
  - `/seller/onboarding` — نیازمند ورود (`/login?next=/seller/onboarding`): فرم درخواست فروشندگی (`POST /api/seller/applications`)، مشاهده وضعیت/یادداشت بررسی درخواست‌های خود، امکان ارسال درخواست تازه پس از رد شدن؛ فقط یک درخواست `pending` برای هر کاربر مجاز است (ایندکس یکتای جزئی)
  - `/admin/sellers` — فقط `admin`: صف بررسی درخواست‌های فروشندگی با جستجو/فیلتر وضعیت، تأیید یا رد با یادداشت (`PATCH /api/admin/seller-applications/[id]`)؛ تأیید به‌صورت تراکنشی نقش `seller` را به کاربر اضافه و پروفایل `approved` را upsert می‌کند و در فهرست عمومی `/sellers` منتشر می‌شود؛ رد نقشی تغییر نمی‌دهد
  - `not-found.tsx` — صفحه ۴۰۴ تمیز؛ مسیر نمایشی قدیمی `[...slug]` حذف شد و مسیرهای قدیمی `/bots`, `/wordpress`, `/automation` به دسته‌بندی‌های واقعی و `/seller` به `/seller/onboarding` در `next.config.ts` ریدایرکت می‌شوند (`/ai`, `/sellers` و `/seller/onboarding` حالا صفحات واقعی خودشان را دارند)
  - **لینک‌های هدر**: در کانفیگ پیش‌فرض لینک‌های دارای صفحه واقعی نمایش داده می‌شوند: پشتیبانی (`/support`)، پیگیری سفارش (`/order-tracking`)، سوالات متداول (`/faq`) در نوار ابزار بالای هدر، `nav-docs` (`/docs`)، `nav-sellers` (`/sellers`) و CTA «شروع فروش» (`/seller/onboarding`) فعال‌اند. آیتم‌های «سفارش‌های من» (لینک `/orders`)، «علاقه‌مندی‌ها»، «سبد خرید» و «اعلان‌ها» در منوی پروفایل قرار دارند (سه مورد آخر کشوی مربوطه را باز می‌کنند)، لینک «سفارش‌های من» در فوتر و منوی موبایل هم اضافه شده و «داشبورد ادمین» فقط برای نقش `admin` دیده می‌شود. آیتم «ابزارها» (`/tools`) با برچسب «جدید» به ناوبری اصلی اضافه شده است. فوتر شامل ستون پشتیبانی با لینک‌های FAQ، پشتیبانی، پیگیری سفارش، مستندات، فروشندگان و دستیار هوش مصنوعی است.
  - **ظاهر و صفحه اصلی**: دو پریست ظاهری جدید `violet` و `graphite` در `lib/theme.ts` اضافه شد؛ تیتر چرخان در هیرو صفحه اصلی (با احترام به `prefers-reduced-motion`)، پس‌زمینه محیطی متحرک ملایم، فونت‌های متغیر Vazirmatn/JetBrains Mono و فشرده‌سازی فاصله‌های ناوبری/مگا‌منو.
- **پنل مدیریت محصولات** (`/admin/products`): ساخت، ویرایش و حذف محصول با قیمت، قیمت قبل از تخفیف/تخفیف (با اعتبارسنجی `compareAt > price`)، نوع قیمت (یک‌بار/ماهانه)، نسخه، آیکون، رنگ کارت، برچسب، ویژگی‌های دوزبانه، نوع تحویل (فایل/لایسنس/سرویس)، فروشنده، امتیاز، تعداد فروش، منتخب و وضعیت انتشار (پیش‌نویس/منتشرشده/آرشیو).
- **پنل مدیریت سفارش‌ها** (`/admin/orders`): فهرست سفارش‌ها همراه با اطلاعات مشتری، شماره پیگیری، اقلام، مبلغ و وضعیت؛ جستجو، فیلتر وضعیت، به‌روزرسانی فهرست، نمایش جزئیات هر سفارش و لغو سفارش‌های «در انتظار پرداخت» (تنها گذار مجاز `pending_payment → cancelled`؛ Audit Log `order.cancel`). در جزئیات هر سفارش، بخش «تحویل و دانلود» (`AdminDeliverablesPanel`) تحویل‌های همان سفارش را نشان می‌دهد: آپلود امن فایل برای موارد `file` (جایگزینی فقط تا قبل از تحویل)، ثبت/ویرایش کلید لایسنس، توضیح سرویس، آزمایش لینک دانلود مشتری (با تأیید صریح، چون تحویل را «تحویل‌شده» ثبت می‌کند) و لغو تحویل با تأیید؛ وضعیت‌ها صادقانه (`در انتظار محتوا`/`آماده تحویل`/`تحویل‌شده`/`لغوشده`) نمایش داده می‌شوند. در جزئیات هر سفارش لینک «مشاهده صورتحساب (رسید / پیش‌فاکتور)» به صفحه چاپی `/orders/[id]/invoice` (در تب جدید با `noopener noreferrer`) نیز قرار دارد.
- **APIها**:
  - `POST /api/auth/register`, `/api/auth/login`, `/api/auth/logout`; `GET /api/auth/me`
  - `GET /api/header-config` (عمومی)، `PUT /api/header-config` (مدیر)
  - `GET /api/products`, `GET /api/products/[id]` (عمومی، فقط منتشرشده)
  - `GET/POST /api/admin/products`, `GET/PUT/DELETE /api/admin/products/[id]` (مدیر + Audit Log)
  - `GET/POST /api/orders` (کاربر واردشده: ثبت و لیست سفارش‌های خودش)، `GET /api/orders/[id]` (فقط صاحب سفارش یا مدیر)، `POST /api/orders/[id]/cancel` (فقط صاحب سفارش و فقط برای `pending_payment`؛ مهمان ۴۰۱، Origin نامعتبر ۴۰۳، غیرمالک/ناموجود ۴۰۴، سایر وضعیت‌ها ۴۰۹؛ لغو تراکنش `pending` و Audit `order.cancel` با `cancelledBy: "customer"`)
  - `GET /api/admin/orders` (مدیر؛ فیلتر `status` و `limit`)، `PATCH /api/admin/orders/[id]` (مدیر؛ فعلاً فقط لغو سفارش در انتظار پرداخت با `status: "cancelled"`)
  - `GET /api/orders/[id]/payment` (صاحب سفارش یا مدیر: وضعیت درگاه و آخرین تراکنش)، `POST /api/orders/[id]/payment` (صاحب سفارش؛ تا فعال‌شدن درگاه واقعی صادقانه `503` با کد `PAYMENT_DISABLED` و بدون ساخت تراکنش)
  - `POST /api/payments/webhook/[provider]` (server-to-server؛ درگاه ناشناخته `404` و درگاه غیرفعال `503`؛ درگاه فعال باید امضای بدنه خام را تأیید کند)
  - `GET /api/orders/[id]/deliverables` (صاحب سفارش یا مدیر: فهرست تحویل‌ها؛ لینک دانلود موقت امضاشده فقط برای فایل‌های در دسترس)
  - `GET /api/deliverables/[id]/download?expires=&token=` (لینک موقت امضاشده/HMAC؛ بدون نشست کاربر؛ امضا/انقضا/وضعیت سفارش و تحویل بررسی می‌شود و فایل از `DELIVERABLES_ROOT` با جلوگیری از traversal استریم می‌شود)
  - `PATCH /api/admin/deliverables/[id]` (مدیر؛ `action: "attach"|"revoke"` + مسیر فایل/کلید لایسنس/توضیح سرویس؛ با Origin + Audit Log)
  - `POST /api/admin/deliverables/[id]/upload` (مدیر؛ `multipart/form-data` با فیلد `file`؛ بررسی Origin و Content-Type، سقف واقعی بدنه/فایل ۲۵ مگابایت، فقط برای مورد نوع `file` در وضعیت `pending`/`available`؛ ذخیره در `DELIVERABLES_ROOT/uploads/<deliverableId>/<token>/<نام‌پاک‌شده>` با نام یکتا، حذف فایل آپلود قبلی هنگام جایگزینی و Audit Log `deliverable.upload`)
  - `GET /api/ai/models` (عمومی؛ کاتالوگ مدل‌های سمت سرور با کش ۵ دقیقه‌ای و وضعیت `configured`/`available` هر ارائه‌دهنده؛ کلیدها هرگز برگردانده نمی‌شوند)، `POST /api/ai/chat` (عمومی؛ بررسی Origin/JSON/سقف ۶۴KB، Zod، محدودیت ۲۰ درخواست/۵ دقیقه بر اساس IP، روتینگ/فالبک مدل و خطاهای ساختاریافته `AI_QUOTA_EXCEEDED`/`AI_TIMEOUT`/`AI_UNAVAILABLE`)
  - `POST /api/orders/track` (عمومی؛ بررسی Origin/JSON/سقف ۴KB، Zod، محدودیت ۲۰ درخواست/۵ دقیقه بر اساس IP؛ تطابق شماره سفارش با ایمیل یا موبایل همان سفارش و پاسخ حداقلی بدون اطلاعات تماس)
  - `GET /api/sellers` (عمومی؛ فهرست فروشندگان تأییدشده از DB)، `GET/POST /api/seller/applications` (کاربر واردشده؛ فهرست درخواست‌های خود و ثبت درخواست تازه با Origin/JSON/سقف ۸KB/Zod/نرخ ۱۰ درخواست در ساعت برای هر کاربر و Audit `seller.application_submitted`؛ درخواست `pending` تکراری یا کاربر تأییدشده `409`)، `GET /api/admin/seller-applications` (مدیر؛ فیلتر `status` و شمارش وضعیت‌ها)، `PATCH /api/admin/seller-applications/[id]` (مدیر؛ `action: "approve"|"reject"` + یادداشت اختیاری؛ تراکنش تأیید نقش `seller` و پروفایل را فعال می‌کند، بررسی دوباره `409`؛ Audit `seller.application_approved`/`seller.application_rejected`)
- **ثبت سفارش (فاز ۲)**: با دکمه «ادامه فرآیند خرید» در سبد، سفارش با قیمت/نام/تحویل خوانده‌شده از دیتابیس (نه کلاینت) و اسنپ‌شات اقلام در `order_items` ثبت می‌شود؛ فقط محصولات `published` پذیرفته می‌شوند، آیتم‌های تکراری ادغام و تعداد ۱ تا ۲۰ محدود می‌شود و وضعیت اولیه `pending_payment` است. هر سفارش شماره پیگیری خوانا و یکتا (`KD-001001` به بعد) می‌گیرد و `orders_count` کاربر و Audit Log (`order.create`) به‌روزرسانی می‌شود. سبد برای هر تلاش خرید یک `idempotencyKey` می‌فرستد تا خطای شبکه یا تلاش دوباره سفارش تکراری نسازد؛ تکرار همان کلید همان سفارش را با پاسخ `200` و `replayed: true` برمی‌گرداند (بدون Audit Log تکراری). پس از ثبت موفق، سبد خالی و کاربر به `/orders/[id]` هدایت می‌شود.
- **پایه پرداخت (فاز ۲، عمداً غیرفعال)**: قرارداد adapter در `lib/payments/provider.ts` و registry درگاه‌ها فقط provider غیرفعال (`disabled`) را دارد؛ `PAYMENT_PROVIDER` تنظیم‌نشده یا ناشناخته هم به همان `disabled` برمی‌گردد. جدول‌های `payment_intents` (حداکثر یک تراکنش `pending` برای هر سفارش، یکتایی `(provider, provider_reference)`) و `payment_events` (یکتایی `(provider, event_id)` برای idempotency) در migration `0004_payments_foundation` اضافه شده‌اند. سرویس `lib/payments/service.ts` چرخه کامل «ساخت تراکنش → رویداد `payment.paid/failed/cancelled` → به‌روزرسانی idempotent سفارش و Audit Log» را پوشش می‌دهد؛ `payment.paid` فقط با رویداد تأییدشده و مبلغ/ارز هم‌خوان، سفارش `pending_payment` را `paid` می‌کند. در محیط عمومی هیچ adapter فعالی ثبت نشده؛ بنابراین `POST /api/orders/[id]/payment` همیشه `503` می‌دهد، `webhook` درگاه غیرفعال `503` است و هیچ سفارشی از مسیر عمومی `paid` نمی‌شود. تست‌ها این چرخه را با provider شبیه‌سازِ تزریق‌شده در سطح سرویس بررسی می‌کنند (نه از طریق API عمومی). لغو سفارش توسط مدیر، تراکنش `pending` آن را هم لغو می‌کند. سفارش‌ها در وضعیت «در انتظار پرداخت» می‌مانند و صفحه سفارش صراحتاً می‌گوید پرداخت آنلاین هنوز فعال نشده است. داده‌های دمو/اعلان جعلی برای کاربران واقعی نمایش داده نمی‌شوند و فقط در پیش‌نمایش زنده پنل هدر (`isPreview`) کاربرد دارند.
- **تحویل امن (فاز ۲)**: migration `0005_deliverables_foundation` جدول `deliverables` را اضافه می‌کند (نوع `file`/`license`/`service`، وضعیت `pending`/`available`/`delivered`/`revoked`، مسیر فایل/کلید لایسنس/توضیح سرویس). پس از `payment.paid` (و همچنین به‌صورت idempotent/خودترمیم در زمان خواندن سفارش پرداخت‌شده) برای هر قلم سفارش ردیف‌های تحویل در وضعیت `pending` ساخته می‌شوند. مدیر از پنل `/admin/orders` (بخش «تحویل و دانلود») فایل را آپلود می‌کند یا کلید لایسنس/توضیح سرویس را ثبت و تحویل را لغو می‌کند؛ همین کارها از API ادمین هم در دسترس است. آپلود فایل فقط برای مورد `file` در وضعیت `pending`/`available` مجاز است (سقف ۲۵ مگابایت، نام فایل پاک‌سازی و مسیر با پوشه توکن یکتا ساخته می‌شود؛ فایل خارج از `public` و زیر `DELIVERABLES_ROOT` می‌ماند). لینک دانلود فایل با HMAC-SHA256 و انقضای موقت امضا می‌شود (`DOWNLOAD_SIGNING_SECRET` در production الزامی)، دانلود از `DELIVERABLES_ROOT` با جلوگیری از path traversal استریم می‌شود و مالکیت/وضعیت سفارش/وضعیت تحویل بررسی می‌شود. کلید لایسنس و توضیح سرویس فقط در حالت در دسترس/تحویل‌شده نمایش داده می‌شوند. **اتصال خودکار منبع لایسنس/فایل واقعی (تولید خودکار کلید یا واکشی از انبار) و revoke خودکار روی بازپرداخت هنوز وجود ندارد**؛ محتوای واقعی را مدیر وارد می‌کند.
- **صورتحساب/رسید قابل چاپ (فاز ۲)**: ماژول `lib/orders/invoice.ts` نمای سند را از داده واقعی سفارش/مشتری/تراکنش می‌سازد. شماره سند پایدار از شماره سفارش ساخته می‌شود (`KD-001001` → `INV-001001`؛ برای ورودی نااستاندارد نسخه پاک‌سازی‌شده حداکثر ۲۴ نویسه یا `INV-UNASSIGNED`). فقط سفارش `paid` رسید پرداخت است و بخش پرداخت را فقط از تراکنش `paid` متعلق به همان سفارش (با ترجیح `paid_at` جدیدتر) می‌گیرد: `provider`، `providerReference`، `amount`، `currency` و `paidAt`؛ `redirectUrl`، `failureReason`، شناسه کاربر و رویدادهای ناموفق هرگز وارد سند نمی‌شوند. سایر وضعیت‌ها (`pending_payment`/`cancelled`/`failed`/`refunded`) پیش‌فاکتور بدون اطلاعات پرداخت‌اند و متن صادقانه وضعیت را توضیح می‌دهد. صفحه `/orders/[id]/invoice` فقط برای صاحب سفارش یا مدیر (`getOrderInvoiceForActor`) قابل مشاهده است، متادیتای `noindex,nofollow` دارد و با `Cache-Control: no-store` سرو می‌شود. سند شامل فروشنده/خریدار، اقلام با تعداد/قیمت واحد/جمع، جمع اقلام، تخفیف، مبلغ کل، یادداشت سفارش، اطلاعات پرداخت (در صورت وجود) و یادآوری «صورتحساب داخلی فروشگاه، نه فاکتور مالیاتی رسمی» است. چاپ یا ذخیره PDF از پنجره چاپ مرورگر (`window.print()`) و استایل `@media print` انجام می‌شود؛ **خروجی PDF سمت سرور و فاکتور مالیاتی رسمی (شماره اقتصادی/امضای دیجیتال) هنوز وجود ندارد**.
- **پنل وضعیت پرداخت و لغو سفارش توسط خریدار (فاز ۲)**: ماژول خالص `lib/payments/panel.ts` (`buildOrderPaymentPanelView`) نمای امن پنل را فقط با `availability` و خلاصه `latestIntent` (`status`، `provider`، `amount`، `currency`، `createdAt` و `paidAt` فقط برای `paid`) می‌سازد و `redirectUrl`، `failureReason`، `providerReference`، شناسه تراکنش و شناسه کاربر را حذف می‌کند. `canPay` فقط وقتی `payment.enabled` و وضعیت سفارش `pending_payment` باشد `true` است. `components/orders/OrderPaymentPanel.tsx` در صفحه سفارش: برای `paid` پیام موفقیت + اطلاعات امن تراکنش `paid`، برای `pending_payment` آخرین تلاش (در صورت وجود) + دکمه «پرداخت آنلاین» (غیرفعال با `disabled`/`data-payment-disabled="true"` تا درگاه فعال نشود و پیام صادقانه غیرفعال‌بودن؛ در صورت فعال‌بودن، `POST /api/orders/[id]/payment` و سپس فقط ریدایرکت به `redirectUrl` معتبر `http(s)` با `isSafePaymentRedirectUrl` که به `lib/payments/url.ts` منتقل و از `service.ts` هم re-export شده)، و برای سایر وضعیت‌ها پیام عدم امکان پرداخت را نشان می‌دهد. `components/orders/OrderCancelButton.tsx` لغو سفارش را فقط برای سفارش خودِ خریدار و فقط در وضعیت `pending_payment` با تأیید درجا انجام می‌دهد (`POST /api/orders/[id]/cancel`؛ مهمان ۴۰۱، Origin نامعتبر ۴۰۳، غیرمالک/ناموجود ۴۰۴، سایر وضعیت‌ها ۴۰۹). لغو، سفارش را `cancelled` و تراکنش‌های `pending` همان سفارش را هم `cancelled` می‌کند (`failure_reason`: «سفارش توسط خریدار لغو شد.») و Audit Log `order.cancel` با `actorId` خریدار و `metadata.cancelledBy: "customer"` ثبت می‌شود؛ مدیر هم از مسیر قبلی و با دلیل «سفارش توسط مدیر لغو شد.» لغو می‌کند. **درگاه واقعی همچنان غیرفعال است و هیچ مسیر عمومی سفارشی را `paid` نمی‌کند.**

## تست و کیفیت کد

```powershell
npm.cmd run typecheck   # tsc --noEmit
npm.cmd run lint        # ESLint 9 flat config (eslint-config-next core-web-vitals + typescript)
npm.cmd test            # Vitest (اجرای یک‌بار)
npm.cmd run test:watch  # Vitest حالت watch
npm.cmd run build       # build تولیدی Next.js
```

گردش کار CI در `.github/workflows/ci.yml` روی push به `main` و pull requestها همین چهار مرحله (`typecheck`، `lint`، `test`، `build`) را با Node 22 اجرا می‌کند.

پوشش تست‌ها (`tests/`):

- `utils-safety.test.ts` — اعتبارسنجی لینک‌ها و پاک‌سازی href در `normalizeHeaderConfig`
- `password-validation.test.ts` — هش/تأیید رمز، اسکیماهای Zod ورود، ثبت‌نام و محصول، نرمال‌سازی موبایل/ایمیل
- `http-api.test.ts` — `readJsonBody`، `readRawBody` و `readMultipartFormData` (سقف حجم واقعی/Content-Length، JSON/UTF-8/Content-Type نامعتبر، پارس فرم multipart)، `assertSameOrigin` و `assertJsonContentType`/`assertMultipartContentType`، `handleRouteError`
- `catalog.test.ts` — روی PGlite در حافظه: کاشت idempotent، فیلتر/جستجو/مرتب‌سازی/صفحه‌بندی، CRUD محصول، پنهان‌بودن پیش‌نویس، خطاهای دامنه
- `api-security.test.ts` — Route Handlerها با mock کوکی: ورود/ثبت‌نام/خروج/me، محدودیت ۱۰ تلاش ناموفق، RBAC روی هدر و محصولات، CSRF، Audit Log، چرخه کامل CRUD از API
- `orders.test.ts` — ساخت سفارش با قیمت سمت سرور و اسنپ‌شات، شماره پیگیری یکتا، رد محصول ناموجود/منتشرنشده، idempotency (سطح repository و API بدون سفارش/Audit تکراری)، لغو مدیر فقط برای `pending_payment` (۴۰۹ برای لغو دوباره)، RBAC و فیلتر API سفارش‌های ادمین، جداسازی دسترسی سفارش‌ها (مالک/دیگران/مدیر)، CSRF و Audit Log ثبت/لغو سفارش
- `payments.test.ts` — غیرفعال‌بودن پیش‌فرض درگاه و پاسخ صادقانه `503`/`404` در API وضعیت/شروع پرداخت و webhook، عدم ساخت تراکنش یا Audit جعلی، و چرخه کامل با provider شبیه‌ساز: ساخت/بازاستفاده تراکنش `pending`، تأیید امضا، رد مبلغ/ارز ناهمخوان یا ارجاع ناشناخته، `paid` شدن idempotent سفارش با Audit یک‌بار، بی‌اثر بودن تکرار/رویداد دیگر، `failed`/`cancelled` و تلاش تازه، و لغو تراکنش در انتظار هنگام لغو سفارش
- `deliverables.test.ts` — ساخت idempotent تحویل‌های `pending` پس از سفارش `paid`، امضای/انقضای لینک دانلود HMAC، RBAC فهرست تحویل، attach/revoke ادمین با Origin/Audit، دانلود امن فقط با لینک موقت معتبر، رد توکن دستکاری‌شده/منقضی/مسیر ناامن/سفارش غیرپرداخت‌شده/تحویل لغوشده، آپلود امن فایل توسط ادمین (RBAC/Origin/Content-Type/فیلد نامعتبر/سقف حجم/نوع غیرفایل/شناسه ناموجود، ذخیره با نام پاک‌سازی‌شده و مسیر یکتا زیر `uploads`، جایگزینی و حذف فایل قبلی، رد آپلود پس از تحویل یا لغو، دانلود خریدار با نام فارسی RFC 5987، Audit `deliverable.upload`)، تست مستقیم helperهای storage و محدودیت‌های سرویس آپلود، و ساخت تحویل پس از webhook پرداخت موفق (provider شبیه‌ساز)
- `invoice.test.ts` — ماژول صورتحساب/رسید: ساخت شماره سند پایدار و امن (`KD-001001` → `INV-001001`، fallback پاک‌سازی‌شده/`INV-UNASSIGNED`)، ساخت رسید فقط برای سفارش `paid` با تراکنش `paid` همان سفارش و فقط فیلدهای مجاز (بدون `redirectUrl`/`failureReason`/شناسه مشتری)، پیش‌فاکتور بدون اطلاعات پرداخت برای سایر وضعیت‌ها، رسید بدون اطلاعات پرداخت برای سفارش `paid` بدون تراکنش معتبر، پاک‌سازی/محدودسازی متن‌ها، خواندن اطلاعات مشتری واقعی از DB، دسترسی مالک/مدیر و `null` برای غیرمالک/ناموجود، و چرخه واقعی پرداخت با provider شبیه‌ساز (تلاش ناموفق → پیش‌فاکتور، پرداخت موفق → رسید با اطلاعات تراکنش `paid` و بدون افشای اسرار)
- `tools-catalog.test.ts` (۱۰ تست) — یکپارچگی کاتالوگ ابزارها: یکتایی شناسه‌ها/دسته‌ها، قاعده صادقانه `href` فقط برای ابزارهای `ready`، وضعیت «به‌زودی» سه ابزار تصویری برجسته (شامل مدل «نوبانانا خودکار»)، شمارش سازگار دسته‌ها، یکتایی/غیرخالی‌بودن قالب‌ها و پیشنهادهای گفتگو، نرمال‌سازی فارسی/عربی/نیم‌فاصله، فیلتر دسته و جستجوی ترکیبی، جستجو بر اساس عنوان/توضیح/مدل/برچسب وضعیت و عدم تغییر کاتالوگ هنگام فیلتر
- `tools-connections.test.ts` (۱۱ تست) — یکپارچگی کتابخانه اتصال‌ها/MCP: ۱۵۱ اتصال مرجع با نام فارسی/انگلیسی یکتا و توضیح غیرخالی، ۶ دسته با شمارش سازگار (۱۴۸ مورد در فهرست اصلی شامل ۳۱ بهره‌وری، ۳۶ توسعه، ۲۲ فروش، ۳۶ داده، ۲۳ محتوا)، سه کارت نمونه فقط با برچسب `previewManaged` و بدون هیچ فیلد اتصال واقعی (`connected`/`installed`/`accessToken`)، ۹ «پیشنهاد محبوب»، فیلتر دسته + جستجوی فارسی/انگلیسی/توضیحات/برچسب دسته/«به‌زودی»، نرمال‌سازی ی/ك/نیم‌فاصله، حالت بدون نتیجه، متن خنثی برای ۱۳ سرویس بدون توضیح در مرجع (بدون placeholder «—») و عدم تغییر ورودی
- `tools-user-features.test.ts` (۵ تست) — یکپارچگی فهرست ویژگی‌های کاربری و منابع آن‌ها
- `ai.test.ts` (۱۷ تست) — نگاشت امن خطاهای ارائه‌دهنده (۴۲۹/۴۰۲/۴۰۱/۴۰۴/۴۰۰/۵xx و تایم‌اوت/شبکه)، ترتیب و حذف تکراری تلاش‌های `planChatAttempts`، فال‌بک `routeChat` (مدل درخواستی → رایگان FreeAI → رایگان OpenCode، پاسخ خالی، `AI_QUOTA_EXCEEDED`/`AI_TIMEOUT`/`AI_UNAVAILABLE` و عدم افشای خطای خام)، اعتبارسنجی Zod و تست‌های Route برای `POST /api/ai/chat` (Origin، ۴۰۰/۴۱۵، موفق، ۴۲۹، محدودیت نرخ) و `GET /api/ai/models` (عدم افشای کلید)
- `rate-limit.test.ts` (۴ تست) — پنجره ثابت، سهمیه باقی‌مانده، `Retry-After`، بازنشانی پس از انقضا و جداسازی کلیدها
- `order-tracking.test.ts` (۷ تست) — نرمال‌سازی شماره سفارش، تطابق شماره + ایمیل/موبایل همان سفارش (از جمله `+98`)، عدم تطابق بین کاربران، پاسخ حداقلی API بدون افشای ایمیل/موبایل/شناسه‌ها/یادداشت، ۴۰۴/۴۰۰/۴۱۵/۴۰۳ و محدودیت نرخ
- `sellers.test.ts` (۳ تست) — فهرست عمومی فروشندگان تأییدشده از DB (بدون تماس تماس)، گردش کامل ثبت‌نام کاربر تازه → درخواست → ۴۰۹ تکراری → فهرست مدیر/۴۰۱/۴۰۳ → تأیید → نقش `seller` + پروفایل `approved` + انتشار عمومی بدون افشای ایمیل/موبایل → ۴۰۹ دوباره‌بررسی/درخواست تازه، و گردش رد درخواست + یادداشت + امکان درخواست تازه

در مجموع ۲۱ فایل و ۲۳۰ تست Vitest عبور می‌کنند.

## ساختار مهم

- `app/` — صفحات (خانه، `products`، `products/[id]`، `categories/[category]`، `login`، `orders`، `orders/[id]`، `orders/[id]/invoice`، `tools`، `ai`، `typography`، `order-tracking`، `faq`، `support`، `docs`، `sellers`، `seller/onboarding`، `admin`، `admin/header`، `admin/products`، `admin/orders`، `admin/sellers`) و API Routeها (`app/api`)
- `components/header/` — هدر، مگا منو، جستجو، اعلان‌ها، پروفایل، منوی موبایل
- `components/catalog/` — کارت محصول، صفحه کاتالوگ، صفحه جزئیات محصول
- `components/auth/` — فرم واقعی ورود/ثبت‌نام
- `components/orders/` — فهرست و جزئیات سفارش‌های کاربر (`OrdersList`، `OrderDetail`)، نمای چاپی صورتحساب/رسید (`OrderInvoiceView`) + ابزار وضعیت/تاریخ (`order-utils.ts`)
- `components/ai/` — صفحه چت هوش مصنوعی (`AiChatPage` با کاتالوگ مدل، وضعیت ارائه‌دهنده‌ها، انتخاب مدل، تاریخچهٔ محلی، پیشنهادهای شروع و اعلان جایگزینی مدل)
- `components/site/` — صفحات عمومی `OrderTrackingPage`، `FaqPage`، `SupportPage`، `DocsPage`، `SellersPage`، `SellerOnboardingPage`
- `components/typography/` — سوییچر فونت (`FontSwitcher`) و صفحه `/typography`
- `components/admin/` — داشبورد مدیریت (`AdminDashboard` با آمار واقعی `lib/repositories/admin-dashboard.ts`)، پنل ویرایش هدر (`AdminApp` در `/admin/header`)، مدیریت محصولات (`AdminProductsManager`)، مدیریت سفارش‌ها (`AdminOrdersManager`)، مدیریت درخواست‌های فروشندگی (`AdminSellersManager`) و پنل مدیریت تحویل‌ها در جزئیات سفارش (`AdminDeliverablesPanel`) + نوار بالای ادمین
- `components/tools/` — فضای کاری ابزارها (`ToolsPage` با سایدبار/سوییچ ابزارها-گفتگو-اتصال‌ها، گفتگوی زنده متصل به `/api/ai/chat`، ابزارهای تصویری، قالب‌ها، کاتالوگ ابزارها و نمای «اتصال‌ها و MCP» با ۳ کارت نمونه و فهرست ۱۴۸ موردی قابل جستجو/فیلتر)؛ داده و فیلتر خالص در `lib/tools/catalog.ts` و `lib/tools/connections.ts` و استایل `.tl-*` در `app/tools.css`
- `components/providers/` — Store/Theme/Contextهای سبد، علاقه‌مندی، زبان، تم
- `lib/db/` — اتصال دوگانه PostgreSQL/PGlite، migrationها، seed
- `lib/auth/` — رمز عبور (`password.ts`)، کاربران/نشست/کوکی (`users.ts`)، guardها (`guard.ts`)
- `lib/models/` — کاتالوگ client-safe (`registry.ts`) و کاتالوگ سمت سرور با کش (`server.ts`)
- `lib/integrations/` — adapterهای مدل (`freeai.ts`، `opencode-inference.ts`، `model-adapter.ts`)، خطای ساختاریافته (`provider-error.ts`) و روتر/فالبک (`model-router.ts`)
- `lib/faq.ts` — محتوای دوزبانهٔ سوالات متداول؛ `lib/rate-limit.ts` محدودکنندهٔ نرخ درون‌حافظه‌ای؛ `lib/repositories/sellers.ts` چرخهٔ فروشندگی و فهرست عمومی
- `lib/http/api.ts` — پاسخ‌های JSON، خطاها، محدودیت/خواندن بدنه JSON، خام و multipart، بررسی Origin و Content-Type
- `lib/payments/` — قرارداد adapter و registry درگاه (`provider.ts`؛ پیش‌فرض `disabled`) و سرویس چرخه پرداخت/webhook (`service.ts`)
- `lib/deliverables/` — لینک دانلود موقت امضاشده (`signed-url.ts`)، سرویس دسترسی/دانلود/آپلود امن (`service.ts`) و ذخیره‌سازی امن فایل زیر `DELIVERABLES_ROOT/uploads` (`storage.ts`)
- `lib/orders/invoice.ts` — ساخت نمای صورتحساب/رسید سفارش (`formatInvoiceNumber`، `buildOrderInvoice`، `getOrderInvoiceForActor`) با تفکیک صادقانه پیش‌فاکتور/رسید و دسترسی مالک/مدیر
- `lib/repositories/` — کوئری‌های کاتالوگ (`catalog.ts`)، سفارش‌ها و مشتری سفارش (`orders.ts`)، پرداخت‌ها (`payments.ts` شامل `getPaidPaymentIntentForOrder`)، تحویل‌ها (`deliverables.ts`) و Audit Log (`audit.ts`)
- `lib/validation/` — اسکیماهای Zod (`auth.ts`, `product.ts`, `order.ts`, `deliverable.ts`, `ai.ts`, `seller.ts`)
- `lib/header-store.ts`, `lib/normalize.ts`, `lib/default-config.ts` — ذخیره‌سازی فایل JSON هدر، نرمال‌سازی امن و کانفیگ پیش‌فرض
- `scripts/db-seed.ts` — اسکریپت migration/seed
- `.github/workflows/ci.yml` — CI برای typecheck/lint/test/build
- `tests/` — تست‌های Vitest

## محیط production

- `DATABASE_URL` را حتماً تنظیم کنید (PGlite فقط برای توسعه/تک‌نمونه است).
- `COOKIE_SECURE=true` را پشت HTTPS قرار دهید (پیش‌فرض بر اساس پروتکل درخواست تشخیص داده می‌شود).
- فایل `data/header-config.json` و `data/backups/` را روی دیسک پایدار نگه دارید (در git نادیده گرفته شده‌اند).
- درگاه پرداخت عمداً غیرفعال است (`PAYMENT_PROVIDER=disabled`)؛ برای فعال‌سازی واقعی باید یک adapter منطبق با `PaymentProvider` پیاده‌سازی و در registry ثبت شود، متغیرهای محیطی درگاه و کلید امضای webhook تنظیم شوند و UI دکمه پرداخت را به `POST /api/orders/[id]/payment` متصل کند. تا آن زمان هیچ پرداخت واقعی یا شبیه‌سازی‌شده‌ای از مسیر عمومی انجام نمی‌شود.
- تحویل امن اکنون UI ادمین دارد: در `/admin/orders` هنگام باز کردن جزئیات سفارش می‌توان فایل را آپلود کرد (زیر `DELIVERABLES_ROOT`، سقف ۲۵ مگابایت)، کلید لایسنس/توضیح سرویس را ثبت و تحویل را لغو کرد. با این حال «خودکار کامل» نیست: ردیف deliverable پس از پرداخت موفق ساخته می‌شود ولی منبع واقعی فایل/کلید (تولید یا واکشی خودکار)، ارسال ایمیل/اعلان و revoke خودکار روی بازپرداخت هنوز پیاده نشده‌اند.
- صورتحساب قابل چاپ اکنون در `/orders/[id]/invoice` (برای صاحب سفارش یا مدیر) در دسترس است: سفارش‌های `paid` «رسید پرداخت» با اطلاعات تراکنش `paid` و بقیه «پیش‌فاکتور» بدون اطلاعات پرداخت می‌گیرند؛ چاپ/ذخیره PDF با پنجره چاپ مرورگر انجام می‌شود. این سند صورت‌حساب داخلی فروشگاه است و **فاکتور مالیاتی رسمی (شماره اقتصادی/امضای دیجیتال/PDF سمت سرور) هنوز پیاده نشده است**.
- کلیدهای مدل هوش مصنوعی فقط سمت سرور خوانده می‌شوند (`FREEAI_API_KEY`/`FREEAI_API_BASE` و `OPENCODE_API_KEY`/`OPENCODE_INFERENCE_BASE` در `.env`؛ هرگز در `.env.example` یا کد کلاینت قرار نمی‌گیرند). در صورتی که سهمیهٔ رایگان یک ارائه‌دهنده تمام شود یا مدل درخواستی در دسترس نباشد، روتر به مدل رایگان بعدی سوییچ می‌کند و اگر همه ناموفق باشند خطای صادقانه برمی‌گرداند؛ هیچ پاسخ ساختگی تولید نمی‌شود. `/tools` همچنان برای تولید تصویر و اتصال‌های MCP فقط پیش‌نمایش است، سیستم تیکت پشتیبانی وجود ندارد و صفحات سبد/اعلان‌های نمونهٔ پنل هدر فقط در `isPreview` نمایش داده می‌شوند.
- فازهای بعدی: اتصال درگاه واقعی + UI پرداخت صادقانه، تکمیل تحویل (اتصال خودکار منبع، اعلان/ایمیل، revoke خودکار روی بازپرداخت)، فاکتور مالیاتی رسمی، پنل کامل فروشنده (محصولات/مالی/تسویه چندگانه)، ابزارهای تصویری واقعی، اتصال واقعی MCP/OAuth، سیستم تیکت پشتیبانی، اعلان‌های DB به‌جای دادهٔ پیش‌نمایش و E2E/مانیتورینگ (فاز ۴).
