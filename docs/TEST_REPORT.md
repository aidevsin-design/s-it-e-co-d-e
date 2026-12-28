# Test Report

## اجرای 10 — 2026-12-28

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm 10.9.3 (اجرای npm از طریق `node .../npm-cli.js`)
- Command runner: مستقیم با Node/npm-cli
- DB: PGlite موجود در `.data/pglite` برای smoke؛ تست‌ها: PGlite حافظه‌ای (`memory://`)
- مرورگر بررسی UI: Chrome headless با `playwright-core` (اسکریپت موقت، خارج از مخزن)

### نتایج
- `npm run typecheck` ✅ PASS (بدون خطا)
- `npm run lint` ✅ PASS (بدون خطا و بدون هشدار)
- `npm test` ✅ PASS
  - Test Files: 12 passed (12)
  - Tests: 167 passed (167)
  - Duration: حدود 81 ثانیه (80.58s)
  - فایل جدید: `tests/tools-connections.test.ts` (۱۰ تست)؛ مجموع از ۱۱ فایل/۱۵۷ تست به **۱۲ فایل/۱۶۷ تست** رسید
- `npm run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیر `/tools` در خروجی build موجود است)
- بدون migration جدید (هر ۵ migration قبلی بدون تغییر و idempotent).
- HTTP smoke روی `next start` تولیدی (پورت ۳۱۱۸) ✅ PASS — **۳۱/۳۱** بررسی:
  - پاسخ `200` با `Content-Type: text/html`؛ نمایش فضای کاری ابزارها (عنوان، بنر خوش‌آمد، ۳ کارت تصویری، ۴ قالب، بخش «درباره این پیش‌نمایش»)
  - وجود لینک سایدبار «اتصال‌ها و MCP» با شمارنده `37` و نبود عبارت گمراه‌کننده «اضافه شده است» و نبود حباب پاسخ ساختگی
  - حفظ لینک‌های واقعی `/products/tts-api`، `/products/seo-api` و `/products?cat=automation`؛ به‌روزرسانی متن صداقت برای کتابخانه اتصال‌ها/MCP
  - نمای اتصال‌ها به‌صورت کلاینتی رندر می‌شود (در HTML اولیه `tools-connections` نیست)؛ اما باندل CSS تولیدی شامل `.tl-mcp-banner`/`.tl-mcp-managed-card`/`.tl-mcp-card`/`.tl-mcp-grid` و باندل JS کلاینت شامل متن‌های نمای اتصال‌ها/MCP است (بررسی مستقیم فایل‌های سرو‌شده)
  - صفحه اصلی `/` → `200` و وجود `href="/tools"` در هدر
- بررسی UI با Chrome headless (اسکریپت موقت Playwright، روی build تولیدی پورت ۳۱۱۸، دسکتاپ ۱۳۶۶×۹۰۰ و موبایل ۳۹۰×۸۴۴) ✅ PASS — **۳۶/۳۶** بررسی:
  - باز شدن نمای «اتصال‌ها و MCP» از سایدبار (برچسب و شمارنده ۳۷)، نمایش عنوان، بنر «هیچ اتصال واقعی برقرار نیست»، ۳ کارت «پیش‌نمایش اتصال‌های مدیریت‌شده» (ElevenLabs/Miro/Gmail) و ۳۴ کارت «همه MCPها»؛ نبود عبارت «اضافه شده است»
  - کلیک «مدیریت (به‌زودی)» → پیام شفاف «فقط پیش‌نمایش رابط است؛ هیچ اتصال واقعی برای مدیریت وجود ندارد» و بسته‌شدن پیام
  - جستجوی انگلیسی `stripe` → ۱ نتیجه «نوار / Stripe» و به‌روزرسانی شمارنده «1 از 34»؛ پاک‌کردن جستجو → ۳۴ مورد؛ جستجوی «میرو» (فقط در کارت‌های نمونه) → حالت خالی و پاک‌کردن فیلترها → ۳۴ مورد
  - فیلتر دسته «فروش و پرداخت» → ۴ مورد؛ ترکیب با جستجوی «جهانی» → ۱ مورد «ایروالکس»؛ پاک‌کردن فیلترها → ۳۴ مورد
  - کلیک «افزودن» → پیام شفاف «هنوز پیاده‌سازی نشده است… هیچ اتصالی ایجاد نمی‌شود» و بدون تغییر فهرست؛ بدون خطای JavaScript صفحه
  - بازگشت به نمای ابزارها با سوییچ «ابزارها» و بازگشت به نمای اتصال‌ها از منوی «بیشتر»
  - موبایل: بدون سرریز افقی، ۳۴ کارت، تک‌ستونه‌بودن کارت‌های مدیریت‌شده، کارکرد منوی «بیشتر»؛ اسکرین‌شات‌های دسکتاپ/فهرست/موبایل بررسی شد

### تغییرات تست این اجرا
- `tests/tools-connections.test.ts` (جدید، ۱۰ تست):
  - یکتایی شناسه/ترتیب ۶ دسته و برچسب‌های فارسی
  - حضور دقیق هر ۳۷ اتصال مرجع با نام‌های انگلیسی مورد انتظار، شناسه‌های امن یکتا، نام/توضیح غیرخالی (بدون placeholder «—») و دسته معتبر
  - صداقت: فقط ۳ مورد `previewManaged` (ElevenLabs/Miro/Gmail) و نبود هیچ فیلد اتصال واقعی (`connected`/`installed`/`accessToken`) در داده‌ها
  - فهرست اصلی ۳۴ موردی بدون کارت‌های نمونه + ۹ «پیشنهاد محبوب» با ترتیب مورد انتظار
  - سازگاری `countMcpByCategory` (۳۴ کل؛ ۱۱ بهره‌وری، ۸ توسعه، ۴ فروش، ۶ داده، ۵ محتوا)
  - فیلتر خالی، جستجوی فارسی/انگلیسی/توضیحات («نوار»، `stripe`، «مفهوم»، «سئو»، «اشتراک‌ها»)، جستجوی برچسب دسته («داده و تحلیل»)
  - نرمال‌سازی نیم‌فاصله/فاصله‌ها («پرداخت ها»، «به‌زودی»)
  - فیلتر دسته + ترکیب با جستجو («جهانی» → Airwallex)، برچسب دسته «فروش و پرداخت» → هر ۴ مورد commerce، حالت بدون نتیجه و عدم تغییر آرایه ورودی

### تست‌های اجرا نشده / شکاف
- هیچ اتصال واقعی (OAuth، حساب خارجی، کلید API، کلاینت MCP یا درخواست شبکه‌ای) پیاده نشده است؛ هر ۳۷ مورد فقط کتابخانه نمایشی‌اند و «مدیریت»/«افزودن» صرفاً پیام شفاف نشان می‌دهد.
- نمای اتصال‌ها با state کلاینتی باز می‌شود و URL/مسیر اختصاصی یا deep-link ندارد؛ رفرش صفحه به نمای پیش‌فرض ابزارها برمی‌گردد.
- متن‌های بخش اتصال‌ها/MCP فقط فارسی‌اند و به i18n دوزبانه متصل نیستند.
- بررسی UI با اسکریپت موقت انجام شد و در مخزن/CI به‌صورت E2E خودکار ثبت نشده است؛ اجرای واقعی GitHub Actions هنوز بررسی نشده است.
- درگاه پرداخت واقعی همچنان عمداً غیرفعال است (`PAYMENT_PROVIDER=disabled`) و هیچ مسیر عمومی سفارشی را `paid` نمی‌کند.

## اجرای 9 — 2026-12-28

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm 10.9.3 (اجرای npm از طریق `node .../npm-cli.js` چون `npm` در PATH شل نبود؛ مسیر Node به PATH کاربر اضافه شد)
- Command runner: مستقیم با Node/npm-cli
- DB: PGlite موجود در `.data/pglite` برای smoke؛ تست‌ها: PGlite حافظه‌ای (`memory://`)
- مرورگر بررسی UI: Chromium headless با `playwright-core` (اسکریپت موقت، خارج از مخزن)

### نتایج
- `npm run typecheck` ✅ PASS (بدون خطا)
- `npm run lint` ✅ PASS (بدون خطا و بدون هشدار)
- `npm test` ✅ PASS
  - Test Files: 11 passed (11)
  - Tests: 157 passed (157)
  - Duration: حدود 75 ثانیه
  - فایل جدید: `tests/tools-catalog.test.ts` (۱۰ تست)؛ مجموع از ۱۰ فایل/۱۴۷ تست به **۱۱ فایل/۱۵۷ تست** رسید
- `npm run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیر `/tools` در خروجی build موجود است)
- بدون migration جدید (هر ۵ migration قبلی بدون تغییر و idempotent).
- HTTP smoke صفحه `/tools` روی `next start` تولیدی (پورت ۳۱۱۸) ✅ PASS — **۲۹/۲۹** بررسی:
  - پاسخ `200` با `Content-Type: text/html`؛ نمایش عنوان «ابزارها، همه در یک جا» و پیام صادقانه «پیش‌نمایش رابط — مدل هوش مصنوعی هنوز متصل نیست»
  - وجود متن‌های بنر خوش‌آمد («سلام 👋»، «امروز چطور می‌تونم کمکت کنم؟»، «پیشنهادهای شروع گفتگو»)، بخش «ابزارهای تصویری» با سه کارت «تولید تصویر» (برچسب «نوبانانا خودکار»)، «بزرگ‌نمایی تصویر» و «حذف پس‌زمینه»، بخش «قالب‌های آماده» با «استفاده از قالب»، بخش «درباره این پیش‌نمایش»، «گفتگوی جدید» و «دسته‌بندی‌ها»
  - کلاس‌های ساختاری `tl-workspace`/`tl-sidebar`/`tl-image-grid`/`tl-template-grid` و لینک‌های واقعی `/products/tts-api`، `/products/seo-api` و `/products?cat=automation`
  - نبود حباب پاسخ ساختگی (`tl-chat-bubble`) و وجود جمله صادقانه «هیچ خروجی ساختگی نمایش داده نمی‌شود»
  - وجود `href="/tools"` در هدر خود صفحه و صفحه اصلی (`/` → `200`)
- بررسی UI با Chromium headless (اسکریپت موقت Playwright، دسکتاپ ۱۳۶۶×۹۰۰ و موبایل ۳۹۰×۸۴۴ + تم تاریک) ✅ PASS — **۳۰/۳۰** بررسی:
  - نمایش عنوان/خوش‌آمد/۳ کارت تصویری/۴ قالب/۸ کارت کاتالوگ؛ نبود سرریز افقی در دسکتاپ و موبایل؛ تک‌ستونه‌شدن کارت‌ها در موبایل و قابل‌مشاهده‌بودن سایدبار
  - فیلتر دسته «تصویر و طراحی» → ۳ ابزار و به‌روزرسانی عنوان؛ جستجوی ترکیبی بدون نتیجه → حالت خالی و پاک‌کردن فیلترها؛ جستجوی «گفتار» در همه دسته‌ها → ۱ نتیجه
  - کلیک روی کارت «به‌زودی» → نمایش پیام شفاف؛ کلیک روی قالب → بازشدن گفتگو، قرارگرفتن متن قالب در composer و اسکرول فضای کاری به بالا؛ ارسال composer → فقط پیام صادقانه «فقط پیش‌نمایش رابط است» و بدون افزودن پاسخ ساختگی؛ کلیک پیشنهاد → پر شدن composer؛ «گفتگوی جدید» → خالی‌شدن composer
  - باز/بسته‌شدن منوی «بیشتر» و بازگشت به بخش قالب‌ها؛ سوییچ «ابزارها/گفتگو»؛ بدون خطای JavaScript صفحه (یک پاسخ ۴۰۴ منبع ایستا در کنسول دیده شد که مربوط به این صفحه نیست)

### تغییرات تست این اجرا
- `tests/tools-catalog.test.ts` (جدید، ۱۰ تست):
  - یکتایی شناسه دسته‌ها و ترتیب/برچسب‌های پنج دسته
  - یکتایی شناسه ابزارها، غیرخالی‌بودن عنوان/توضیح، عضویت در دسته معتبر، قاعده صادقانه: فقط `status: "ready"` دارای `href` داخلی امن (`/...`) و `soon` بدون `href`
  - برجسته‌بودن سه ابزار تصویری (`image-gen`، `image-upscale`، `image-remove-bg`) با وضعیت `soon` و مدل «نوبانانا خودکار» برای تولید تصویر
  - سازگاری `countToolsByCategory` با مجموع ابزارها و شمارش دسته‌ها
  - یکتایی/غیرخالی‌بودن قالب‌ها و پیشنهادهای گفتگو
  - `normalizeToolsQuery`: تبدیل ی/ك عربی، حذف نیم‌فاصله و فشرده‌سازی فاصله‌ها
  - `filterTools`: فیلتر خالی/دسته، ترکیب دسته+جستجو، حالت بدون نتیجه، جستجو در عنوان/توضیح/مدل/برچسب وضعیت («آماده»/«به‌زودی») و عدم تغییر آرایه ورودی

### تست‌های اجرا نشده / شکاف
- مدل واقعی هوش مصنوعی/تولید تصویر/حذف پس‌زمینه/بزرگ‌نمایی/خلاصه‌ساز وجود ندارد؛ ۵ ابزار «به‌زودی»، گفتگو، پیشنهادها و قالب‌ها فقط پیش‌نمایش رابط هستند و ارسال پیام واقعی انجام نمی‌شود.
- متن‌های `/tools` به i18n دوزبانه متصل نیستند و نسخه انگلیسی صفحه وجود ندارد.
- بررسی UI با اسکریپت موقت انجام شد و در مخزن/CI به‌صورت E2E خودکار ثبت نشده است؛ اجرای واقعی GitHub Actions هنوز بررسی نشده است.
- درگاه پرداخت واقعی همچنان عمداً غیرفعال است (`PAYMENT_PROVIDER=disabled`) و هیچ مسیر عمومی سفارشی را `paid` نمی‌کند.

## اجرای 8 — 2026-12-27

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)
- DB تست: PGlite حافظه‌ای (`memory://`)؛ smoke: build تولیدی + PGlite فایل موقت

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS (بدون خطا و بدون هشدار)
- `npm.cmd run test` ✅ PASS
  - Test Files: 10 passed (10)
  - Tests: 147 passed (147)
  - Duration: 59.09s
  - فایل جدید: `tests/order-payment-cancel.test.ts` (۹ تست)؛ `tests/orders.test.ts` از ۸ به ۹ تست رسید (آمار داشبورد)
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیرهای جدید `/tools`، `/admin/header` و `/api/orders/[id]/cancel` در خروجی build دیده شدند)
- بدون migration جدید (هر ۵ migration قبلی بدون تغییر و idempotent).

### تغییرات تست این اجرا
- `tests/orders.test.ts` — `describe("admin dashboard stats")`: آمار قبل/بعد از سفارش `pending_payment` و سفارش `paid` (fixture با SQL) شامل `orders.total`، `paidCount`، `revenuePaid`، `byStatus`، سفارش‌های ۳۰ روز اخیر، سازگاری مجموع محصولات، `recentOrders.length ≤ 8` و نبود `password` در خروجی.
- `tests/order-payment-cancel.test.ts` (جدید، ۹ تست):
  - `buildOrderPaymentPanelView`: فقط فیلدهای مجاز تراکنش (`amount`/`currency`/`provider`/`status`/`createdAt`/`paidAt` برای `paid`) و حذف `redirectUrl`/`failureReason`/`providerReference`/شناسه‌ها؛ `canPay` فقط با درگاه فعال + `pending_payment`؛ داده نامعتبر/تاریخ نامعتبر/مبلغ منفی → fallback.
  - لغو خریدار در repository/API: فقط مالک، لغو تراکنش `pending` با دلیل خریدار، لغو دوباره `409`، سفارش `paid` `409`، مهمان `401`، Origin نامعتبر `403`، شناسه بدفرمت `400`، غیرمالک/ناموجود `404`، پاسخ `no-store`، Audit یک‌بار `order.cancel` با `cancelledBy: "customer"`، عدم امکان شروع پرداخت پس از لغو.
  - پنل با داده واقعی: غیرفعال در ابتدا؛ تراکنش `pending` با provider شبیه‌ساز و عدم افشای اسرار در نما؛ پرداخت موفق با webhook → `paid` شدن سفارش، `canPay: false`، نمایش `paidAt` و عدم افشای اسرار.
- مجموع تست‌ها: ۹ فایل / ۱۳۷ تست → **۱۰ فایل / ۱۴۷ تست**

### تست‌های اجرا نشده / شکاف
- HTTP smoke اختصاصی برای اجرای ۸ (داشبورد `/admin`، انتقال `/admin/header`، صفحه `/tools`، لغو خریدار از UI و پنل پرداخت در build تولیدی) اجرا نشد؛ منطق سمت سرور با Vitest پوشش داده شد و build موفق بود.
- کلیک واقعی مرورگر/Playwright برای داشبورد، پنل پرداخت، لغو خریدار، صفحه ابزارها، پریست‌های تم و تیتر چرخان آزمایش نشد.
- درگاه پرداخت واقعی همچنان غیرفعال است؛ رویداد refund، اعلان/ایمیل، منبع خودکار فایل/لایسنس و فاکتور مالیاتی رسمی پیاده نشده‌اند. ۵ ابزار صفحه `/tools` و پیش‌نمایش دستیار ایستا هستند.
- اجرای واقعی CI روی GitHub Actions هنوز بررسی نشده است.

## اجرای 7 — 2026-12-26

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)
- DB تست: PGlite حافظه‌ای (`memory://`)؛ smoke: build تولیدی + PGlite فایل موقت + ریشه فایل تحویل موقت

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS (بدون خطا و بدون هشدار)
- `npm.cmd run test` ✅ PASS
  - Test Files: 9 passed (9)
  - Tests: 137 passed (137)
  - Duration: 65.00s
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیر جدید `/orders/[id]/invoice` در خروجی build دیده شد)
- `npm.cmd run db:migrate` روی `.data/pglite` ✅ PASS (بدون migration جدید؛ هر ۵ migration قبلی اعمال‌شده و اجرا idempotent است)
- HTTP smoke صورتحساب/رسید روی `next start` تولیدی (پورت 3117، DB موقت، `DELIVERABLES_ROOT` موقت) ✅ PASS — ۴۰/۴۰ بررسی:
  - ورود خریدار/فروشنده/مدیر `200` و کوکی نشست `HttpOnly`/`SameSite=Lax`؛ مهمان روی صورتحساب سفارش `pending` و `paid` به `/login?next=/orders/<id>/invoice` هدایت (۳۰۷) و هیچ شماره سند/اطلاعات رسید در پاسخ هدایت افشا نمی‌شود
  - پیش‌فاکتور خریدار (`pending_payment`): `200` HTML، `Cache-Control` شامل `no-store`، متای `robots noindex, nofollow`، عنوان `h1` برابر «پیش‌فاکتور سفارش»، جمله «این سند پیش‌فاکتور است» و نبود جمله رسید؛ نمایش شماره سند `INV-XXXXXX` و شماره سفارش `KD-XXXXXX`، نام/ایمیل/موبایل واقعی خریدار، قلم سفارش، یادداشت، مبلغ کل با قالب‌بندی فارسی، وضعیت «در انتظار پرداخت» و یادداشت‌های صادقانه (پرداخت‌نشده + نه فاکتور مالیاتی رسمی)، دکمه «چاپ / ذخیره PDF» و نوار `.s-no-print`، بدون هیچ اطلاعات تراکنش
  - رسید پرداخت خریدار (`paid`): `200`، `no-store`، `noindex`، عنوان `h1` برابر «رسید پرداخت سفارش» + جمله «این سند رسید پرداخت سفارش است» و نبود جمله پیش‌فاکتور؛ نمایش شماره سند/سفارش، خریدار و هر دو قلم، مبلغ کل/مبلغ پرداخت‌شده/یادداشت، `smoke-gateway`، `SMOKE-PAID-001` و برچسب‌های تاریخ/درگاه پرداخت؛ **عدم افشای** `redirect_url` درگاه، `failure_reason`، شناسه/مرجع تراکنش ناموفق جدیدتر (که در DB همان سفارش وجود داشت) و هر ۶ نشانگر محرمانه؛ نبود پیام «هنوز پرداخت نشده» و حفظ یادآوری «نه فاکتور مالیاتی رسمی»
  - سفارش `cancelled`: `200`، عنوان `h1` پیش‌فاکتور، وضعیت «لغوشده»، بدون اطلاعات پرداخت/اسرار
  - فروشنده غیرمالک (`arash`) برای پیش‌فاکتور و رسید خریدار `404` بدون افشای شماره سند/مشتری/مرجع پرداخت/اسرار؛ شناسه ناموجود `404`
  - مدیر (`negar`) به رسید `paid` و پیش‌فاکتور `pending` خریدار `200` دارد و اسرار تراکنش در پاسخ مدیر هم نیست
  - صفحه `/orders/[id]` سفارش `paid` لینک `/orders/<id>/invoice` با متن «مشاهده رسید پرداخت» و سفارش `pending` لینک با متن «مشاهده پیش‌فاکتور» دارد
  - پرداخت همچنان صادقانه غیرفعال است: `GET /api/orders/[id]/payment` → `enabled: false`/`provider: "disabled"` و `POST` → `503 PAYMENT_DISABLED`؛ صفحه `/admin/orders` برای مدیر رندر می‌شود و خریدار مسدود است

### تغییرات تست این اجرا
- اضافه شد: `tests/invoice.test.ts` (۹ تست):
  - `formatInvoiceNumber`: تبدیل شماره استاندارد/حروف کوچک/فاصله‌دار `KD-` به `INV-`، ورودی خالی/نامعتبر → `INV-UNASSIGNED`، پاک‌سازی ورودی شبیه HTML، حفظ fallback الفبایی‌عددی و سقف ۲۴ نویسه
  - `buildOrderInvoice`: سفارش `paid` + تراکنش `paid` → رسید با فقط فیلدهای مجاز پرداخت و بدون `redirectUrl`/`failureReason`/شناسه مشتری؛ وضعیت‌های `pending_payment`/`cancelled`/`failed`/`refunded` → پیش‌فاکتور بدون اطلاعات پرداخت؛ سفارش `paid` با تراکنش `null`/`failed`/`pending`/`cancelled`/متعلق به سفارش دیگر → رسید بدون اطلاعات پرداخت؛ پاک‌سازی/محدودسازی طول متن‌ها (یادداشت تا ۱۰۰۰ نویسه)
  - PGlite واقعی: خواندن `getOrderCustomer` از کاربر واقعی و `null` برای سفارش ناموجود؛ دسترسی صورتحساب برای مالک و مدیر و `null` برای کاربر دیگر/فروشنده/مدیر روی سفارش ناموجود/ورودی خالی؛ چرخه پرداخت با provider شبیه‌ساز (تراکنش ناموفق → سفارش `pending_payment` و پیش‌فاکتور؛ پرداخت موفق بعدی → رسید با `getPaidPaymentIntentForOrder` و عدم افشای اسرار)؛ سفارش لغوشده → پیش‌فاکتور؛ سفارش `paid` بدون تراکنش (fixture مستقیم DB) → رسید بدون اطلاعات پرداخت
- مجموع تست‌ها: ۸ فایل / ۱۲۸ تست → **۹ فایل / ۱۳۷ تست**

### تست‌های اجرا نشده / شکاف
- کلیک واقعی دکمه «چاپ / ذخیره PDF»، دیالوگ چاپ مرورگر و رندر بصری خروجی PDF در مرورگر واقعی/Playwright آزمایش نشد؛ HTML رندرشده، وجود کنترل چاپ/کلاس‌های `@media print`، build و smoke پوشش داده شد.
- فاکتور مالیاتی رسمی (شماره اقتصادی/امضای دیجیتال/PDF سمت سرور)، اعلان/ایمیل، اتصال خودکار منبع واقعی فایل/لایسنس، رویداد refund و revoke خودکار، و UI پرداخت همچنان پیاده نشده‌اند؛ پرداخت عمداً غیرفعال است.
- اجرای واقعی CI روی GitHub Actions هنوز بررسی نشده است.

## اجرای 6 — 2026-12-26

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)
- DB تست: PGlite حافظه‌ای (`memory://`)؛ smoke: build تولیدی + PGlite فایل موقت + ریشه فایل تحویل موقت

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS (بدون خطا و بدون هشدار)
- `npm.cmd run test` ✅ PASS
  - Test Files: 8 passed (8)
  - Tests: 128 passed (128)
  - Duration: 50.05s
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیر جدید `/api/admin/deliverables/[id]/upload` در خروجی build دیده شد)
- `npm.cmd run db:migrate` روی `.data/pglite` ✅ PASS (بدون migration جدید؛ هر ۵ migration قبلی اعمال‌شده و اجرا idempotent است)
- HTTP smoke آپلود/تحویل روی `next start` تولیدی (پورت 3110، DB موقت، `DELIVERABLES_ROOT` موقت) ✅ PASS — ۳۸/۳۸ بررسی:
  - آماده‌بودن سرور (`GET /api/products` = 200)، `401` مهمان برای فهرست تحویل و آپلود
  - ورود خریدار + مشاهده سفارش `paid` (fixture موقت `KD-001001`) با دو تحویل `pending` (فایل/لایسنس) و پنهان‌بودن کامل محتوا (`downloadUrl`/`licenseKey`/`filePath` = null)
  - `403` خریدار برای آپلود ادمین؛ ساخت سفارش جدید `pending_payment` با شماره خوانا `KD-001002`، نداشتن تحویل، `503 PAYMENT_DISABLED` در شروع پرداخت، `enabled: false` و باقی‌ماندن سفارش در `pending_payment`
  - ورود ادمین؛ `403` Origin نامعتبر، `415` Content-Type غیر multipart، `400 FILE_EMPTY` فایل خالی، `409 DELIVERABLE_NOT_FILE` برای مورد لایسنس، `404` شناسه ناموجود
  - آپلود موفق با نام ناامن فارسی `../../راهنما<1>:*.txt`: `200` و وضعیت `available`، ذخیره در `uploads/<deliverableId>/<token>/راهنما-1---.txt` و وجود فایل در `DELIVERABLES_ROOT`
  - نمای خریدار: `available` + `downloadUrl` امضاشده (`expires` + `token` ۶۴ رقمی) و `filePath` null
  - دانلود مهمان با لینک امضاشده: `200` با محتوای دقیق، هدرهای `Content-Disposition: attachment` با `filename*=UTF-8''...` فارسی، `Content-Type: application/octet-stream`، `Cache-Control: private, no-store`، `X-Content-Type-Options: nosniff`
  - تغییر خودکار به `delivered` با `deliveredAt`؛ آپلود دوباره روی `delivered` → `409 DELIVERABLE_DELIVERED`
  - ثبت کلید لایسنس با `PATCH` ادمین → `200 available` و نمایش کلید به خریدار
  - رندر صفحه `/orders/[id]` خریدار با بخش «تحویل و دانلود» و صفحه `/admin/orders` ادمین با عبارت مدیریت تحویل و شماره سفارش؛ API ادمین سفارش `paid` را با اطلاعات مشتری برمی‌گرداند
  - لغو لایسنس و فایل → `200 revoked`؛ لینک امضاشده قبلی → `410 DELIVERABLE_REVOKED`؛ توکن دستکاری‌شده → `400 DOWNLOAD_TOKEN_INVALID`؛ آپلود روی لغوشده → `409 DELIVERABLE_REVOKED`؛ نمای خریدار پس از لغو بدون کلید/لینک/مسیر
  - فروشنده غیرمالک → `404` برای فهرست تحویل

### تغییرات تست این اجرا
- `tests/deliverables.test.ts` از ۷ به ۱۴ تست رسید (۷ تست جدید):
  - آپلود API: `401` مهمان، `403` خریدار، `403` Origin نامعتبر، `415` Content-Type غیر multipart، `400 FILE_REQUIRED` برای فیلد متنی/فرم بدون فایل، `400 FILE_EMPTY`، `413` بر اساس `Content-Length`، `404` شناسه ناموجود، `409 DELIVERABLE_NOT_FILE` برای لایسنس، و بدون تغییر وضعیت/Audit
  - چرخه کامل آپلود ادمین: نام ناامن → مسیر `uploads/<id>/<token>/<safeName>`، ذخیره محتوا، Audit `deliverable.upload`، نمای خریدار با لینک امضاشده و `filePath` پنهان، دانلود واقعی با هدرهای امن و `filename*`، `delivered` شدن، رد جایگزینی پس از `delivered`، جایگزینی موفق در `available` با حذف فایل و پوشه توکن قبلی و Audit دوم، رد آپلود پس از `revoke` و دست‌نخورده‌ماندن فایل فعلی
  - helperهای storage: `resolveWithinRoot` (traversal/مطلق/ریشه)، `sanitizeUploadFileName` (مسیر، کاراکتر غیرمجاز ویندوز، نام رزرو، فارسی، طول)، `isUploadPath`، `storeUploadedDeliverableFile` (نام یکتا/محتوا/`wx`) و `removeUploadedDeliverableFile` (پاک‌سازی پوشه خالی، محدود به `uploads`)
  - سرویس `uploadDeliverableFileAsAdmin`: `FILE_EMPTY`، `FILE_TOO_LARGE`، شناسه ناموجود `null`، `DELIVERABLE_NOT_FILE` و عدم ذخیره فایل
- `tests/http-api.test.ts` از ۱۵ به ۲۰ تست رسید (۵ تست جدید):
  - پارس FormData معتبر (فایل + فیلد متنی)، رد `415` برای Content-Type غیر multipart، رد `400` بدنه خالی/ساختار multipart نامعتبر، رد `413` حجم واقعی و `Content-Length` بزرگ‌تر از سقف، و تست `assertMultipartContentType`

### تست‌های اجرا نشده / شکاف
- کلیک واقعی مرورگر (Playwright) روی پنل ادمین انجام نشد؛ منطق پنل با typecheck/build/رندر صفحات بررسی شد و رفتار API آن با تست و smoke پوشش داده شد.
- جایگزینی فایل در smoke تولیدی تکرار نشد (در تست‌های Vitest پوشش داده شده است).
- اتصال خودکار منبع واقعی فایل/لایسنس، فاکتور رسمی، اعلان/ایمیل، revoke خودکار روی بازپرداخت و UI پرداخت پیاده نشده‌اند؛ پرداخت همچنان عمداً غیرفعال است.
- اجرای واقعی CI روی GitHub Actions هنوز بررسی نشده است.

## اجرای 5 — 2026-12-25

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)
- DB تست: PGlite حافظه‌ای (`memory://`)؛ smoke: build تولیدی + PGlite فایل موقت + ریشه فایل تحویل موقت

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS
- `npm.cmd run test` ✅ PASS
  - Test Files: 8 passed (8)
  - Tests: 116 passed (116)
  - Duration: 45.90s
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیرهای جدید `/api/orders/[id]/deliverables`، `/api/deliverables/[id]/download`، `/api/admin/deliverables/[id]` در خروجی build دیده شدند)
- `npm.cmd run db:migrate` روی `.data/pglite` ✅ PASS (migration `0005_deliverables_foundation` اعمال شد)
- HTTP smoke تحویل روی `next start` تولیدی (پورت 3109، DB موقت، `DELIVERABLES_ROOT` موقت) ✅ PASS — ۱۵/۱۵ بررسی:
  - login خریدار، `401` برای مهمان روی لیست تحویل، `200` برای مالک با deliverableهای `file/license` در حالت `available`
  - لینک دانلود امضاشده فقط برای فایل در دسترس برگردانده شد و `filePath` خام افشا نشد؛ کلید لایسنس فقط برای مورد لایسنس برگشت
  - دانلود با لینک امضاشده بدون نشست کاربر `200` با بدنه فایل و هدرهای `Content-Disposition`/`Cache-Control`/`X-Content-Type-Options`
  - توکن دستکاری‌شده `400` (`DOWNLOAD_TOKEN_INVALID`)
  - فروشنده غیرمالک `404`، مدیر `200`
  - revoke ادمین با Origin نامعتبر `403`، revoke معتبر `200`
  - دانلود پس از revoke `410` (`DELIVERABLE_REVOKED`) و نمای خریدار بدون لینک/کلید/مسیر

### تغییرات تست این اجرا
- اضافه شد: `tests/deliverables.test.ts` (۷ تست):
  - ساخت deliverable برای سفارش پرداخت‌نشده رد می‌شود (`409 ORDER_NOT_PAID`)؛ برای سفارش `paid` idempotent است و نوع‌ها از `delivery` قلم سفارش ساخته می‌شوند
  - امضای HMAC لینک دانلود معتبر/دستکاری/انقضا
  - API لیست تحویل: `401` مهمان، `403/404` دسترسی نامعتبر، `200` مالک/ادمین، عدم افشای `filePath` خام، نمایش لینک/کلید فقط پس از attach
  - API ادمین `PATCH`: auth/RBAC/Origin/بدنه نامعتبر/شناسه ناموجود
  - دانلود: موفق با لینک موقت، Audit `deliverable.download`، تغییر وضعیت به `delivered`، رد توکن دستکاری‌شده/بدون توکن/منقضی، رد دانلود نوع غیر فایل، فایل غایب `404`
  - revoke و مسیر ناامن (`../`) و سفارش غیرپرداخت‌شده (`403 ORDER_NOT_PAID`) دانلود را مسدود می‌کنند؛ پس از revoke لینک/کلید افشا نمی‌شود
  - یکپارچه‌سازی پرداخت: بعد از `payment.paid` (provider شبیه‌ساز) deliverableهای `pending` ساخته می‌شوند

### تست‌های اجرا نشده / شکاف
- UI آپلود فایل/مدیریت محتوای deliverable در پنل ادمین وجود ندارد؛ attach از API تست شده است.
- اتصال خودکار منبع واقعی فایل/لایسنس و فاکتور رسمی پیاده نشده است.
- E2E مرورگر (Playwright) اجرا نشد.
- CI workflow اضافه شده اما اجرای واقعی آن روی GitHub Actions هنوز بررسی نشده.

## اجرای 4 — 2026-12-25

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)
- DB تست: PGlite حافظه‌ای (`memory://`)؛ HTTP smoke: build تولیدی + PGlite فایل موقت

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS (بدون خطا و بدون هشدار)
- `npm.cmd run test` ✅ PASS
  - Test Files: 7 passed (7)
  - Tests: 109 passed (109)
  - Duration: 35.46s
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ با محیط تمیز مطابق CI، بدون متغیرهای DB؛ مسیرهای جدید `/api/orders/[id]/payment` و `/api/payments/webhook/[provider]` در خروجی build دیده شدند)
- HTTP smoke پرداخت روی `next start` تولیدی (پورت 3108، DB موقت) ✅ PASS — ۱۶/۱۶ بررسی:
  - ورود خریدار، ثبت سفارش `pending_payment` با شماره `KD-XXXXXX`
  - وضعیت پرداخت مهمان `401`؛ خریدار `200` با `payment: { enabled: false, provider: "disabled", reason: "PAYMENT_PROVIDER_NOT_CONFIGURED" }` و `intent: null`
  - شروع پرداخت با Origin نامعتبر `403`؛ شروع پرداخت خریدار `503` با کد `PAYMENT_DISABLED` و بدون تغییر وضعیت سفارش
  - سفارش پس از تلاش پرداخت همچنان `pending_payment` است
  - فروشنده (غیرمالک) برای وضعیت/شروع پرداخت `404` می‌گیرد؛ مدیر وضعیت را `200` می‌بیند ولی شروع پرداخت برایش `404` است
  - webhook درگاه `disabled` → `503` (`PAYMENT_DISABLED`) و درگاه ناشناخته → `404`
  - API سفارش‌های ادمین هیچ سفارش `paid` جعلی نشان نمی‌دهد و صفحه `/orders/[id]` همچنان پیام صادقانه «پرداخت آنلاین هنوز فعال نشده است» را دارد
- HTTP smoke رگرسیون سفارش‌ها روی همان build/DB ✅ PASS — ۲۳/۲۳ بررسی (جزئیات در اجرای ۳).
- بررسی migration `0004_payments_foundation` روی `.data/pglite` ✅ PASS — `npm.cmd run db:migrate` موفق و جدول‌های `payment_intents` و `payment_events` در DB ساخته شدند (چهار migration `0001` تا `0004` ثبت شده‌اند).

### تغییرات تست این اجرا
- اضافه شد: `tests/payments.test.ts` (۱۱ تست):
  - غیرفعال‌بودن provider پیش‌فرض و مقاوم‌بودن در برابر `PAYMENT_PROVIDER` ناشناخته؛ `findPaymentProvider` برای provider ناشناخته `null`
  - خطای `PaymentUnavailableError` از adapter غیرفعال و رد آدرس‌های ناامن (`javascript:`، `data:`، اطلاعات ورود در URL)
  - API وضعیت/شروع پرداخت: `401` مهمان، `200` صاحب سفارش و مدیر با `enabled: false`، `403` Origin نامعتبر، `503` با `PAYMENT_DISABLED` و نبود تراکنش/Audit، `404` فروشنده غیرمالک و `404` شروع پرداخت توسط مدیر
  - webhook: درگاه غیرفعال `503` (حتی با حروف بزرگ)، درگاه ناشناخته/شناسه نامعتبر `404`، نبود رکورد در `payment_events`
  - چرخه کامل با provider شبیه‌ساز تزریقی (سطح سرویس): ساخت تراکنش `pending` و بازاستفاده در تلاش مجدد، رد سفارش لغوشده، رد پاسخ نامعتبر/خطای درگاه بدون ثبت تراکنش
  - webhook معتبر: `paid` شدن سفارش و تراکنش، Audit Log یک‌بار با metadata، idempotency تکرار همان `eventId`، بی‌اثر بودن رویداد دیگر روی تراکنش نهایی و رد پرداخت دوباره
  - رد امضای نامعتبر، مبلغ/ارز ناهمخوان، ارجاع ناشناخته و رویداد نامعتبر بدون تغییر وضعیت/Audit
  - رویدادهای `failed`/`cancelled`: سفارش `pending_payment` می‌ماند و تلاش تازه تراکنش جدید می‌سازد
  - لغو سفارش توسط مدیر: تراکنش `pending` هم لغو می‌شود و webhook دیرهنگام پرداخت را ثبت نمی‌کند
- `tests/http-api.test.ts` گسترش یافت (۲ تست جدید، مجموع ۱۵ تست):
  - `readRawBody` بدنه خام را بدون تغییر و بدون نیاز به Content-Type JSON برمی‌گرداند
  - رد بدنه خالی (`400`)، UTF-8 نامعتبر (`400`) و حجم بیش از سقف (`413`)

### تست‌های اجرا نشده / شکاف
- درگاه پرداخت واقعی متصل نیست؛ رویداد `paid` فقط در سطح سرویس با provider شبیه‌ساز تست شده و از مسیر عمومی API/webhook قابل دستیابی نیست.
- رویداد `payment.refunded`/بازپرداخت، فاکتور رسمی و تحویل فایل/لایسنس پیاده و تست نشده‌اند.
- E2E مرورگر (Playwright) اجرا نشد.
- گردش کار CI اضافه شد اما اجرای واقعی آن روی GitHub Actions هنوز مشاهده/تأیید نشده است.

## اجرای 3 — 2026-12-25

### محیط
- OS: Windows (win32)
- Node: v22.21.0 / npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)
- DB تست: PGlite حافظه‌ای (`memory://`)؛ HTTP smoke: build تولیدی + PGlite فایل موقت

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS
- `npm.cmd run test` ✅ PASS
  - Test Files: 6 passed (6)
  - Tests: 96 passed (96)
  - Duration: 28.51s
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack؛ مسیرهای جدید `/orders`، `/orders/[id]`، `/admin/orders`، `/api/admin/orders` و `/api/admin/orders/[id]` در خروجی build دیده شدند)
- HTTP smoke روی `next start` تولیدی (پورت 3107، DB موقت) ✅ PASS — ۲۳/۲۳ بررسی:
  - ریدایرکت مهمان از `/orders` و `/orders/[id]` به `/login?next=...`
  - ورود خریدار و وجود لینک «سفارش‌های من» در HTML خانه (بدون لینک‌های قدیمی `demo.*`)
  - ثبت سفارش (۲۰۱ با شماره `KD-XXXXXX`)، تکرار idempotent (۲۰۰ با `replayed: true` و همان شناسه)
  - نمایش سفارش در `/orders` و `/orders/[id]` و ۴۰۴ برای سفارش ناموجود
  - مسدودبودن `/admin/orders` و `/api/admin/orders` برای خریدار (ریدایرکت به خانه / ۴۰۳)
  - فهرست ادمین با اطلاعات مشتری و ناوبری سفارش‌ها در نوار ادمین
  - لغو سفارش توسط ادمین (۲۰۰)، لغو دوباره (۴۰۹)، Origin نامعتبر (۴۰۳) و نمایش وضعیت «لغوشده» به خریدار
- بررسی migration `0003_orders_tracking` روی DB دارای migrationهای ۰۰۰۱/۰۰۰۲ و یک سفارش قدیمی ✅ PASS — backfill به `KD-001001`، ادامه sequence از ۱۰۰۲ و جلوگیری از شماره تکراری.

### تغییرات تست این اجرا
- `tests/orders.test.ts` گسترش یافت (۸ تست):
  - سازگارسازی با خروجی `{ order, created }` و بررسی شماره پیگیری خوانا
  - idempotency در repository (همان کاربر/کاربر دیگر) و API (۲۰۱ سپس ۲۰۰، بدون سفارش یا Audit تکراری، کلید نامعتبر ۴۰۰)
  - لغو مدیر در repository (فقط `pending_payment`، خطای ۴۰۹ برای لغو دوباره، حفظ سفارش برای مشتری، فیلتر ادمین)
  - API ادمین: ۴۰۱ مهمان، ۴۰۳ خریدار/فروشنده، فهرست با اطلاعات مشتری، فیلتر `status`/`limit`، بدنه/شناسه/Origin نامعتبر، ۴۰۴، لغو موفق و ۴۰۹ تکراری، Audit Log `order.cancel`

### تست‌های اجرا نشده / شکاف
- E2E مرورگر (Playwright) اجرا نشد؛ تعامل UI سبد خرید و پنل ادمین (کلیک واقعی مرورگر) به‌صورت HTTP smoke و تست‌های API پوشش داده شد، نه کلیک مرورگر.
- پرداخت واقعی/درگاه وجود ندارد؛ سناریوهای `paid`/`failed`/`refunded` در آن اجرا عمداً پیاده‌سازی نشده بودند (در اجرای ۴ پایه مدل و ماشین حالت با provider شبیه‌ساز اضافه شد).

## اجرای 2 — 2026-12-24

### محیط
- OS: Windows (win32)
- Node/Package manager: npm (lockfile موجود)
- Command runner: `npm.cmd` (PowerShell)

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS
- `npm.cmd test` ✅ PASS
  - Test Files: 6 passed (6)
  - Tests: 92 passed (92)
  - Duration: 28.99s
- `npm.cmd run build` ✅ PASS (Next.js 16.5.3 Turbopack, compiled successfully)

### تغییرات تست این اجرا
- اضافه شد: `tests/orders.test.ts`
  - تست یکپارچه repository: ساخت سفارش با قیمت سمت سرور، اسنپ‌شات آیتم، محاسبه total، همگام‌سازی `orders_count`، رد محصول ناموجود/منتشرنشده.
  - تست API: `401` بدون ورود، `400` برای payload نامعتبر، `201` برای ساخت سفارش، `GET` لیست/جزئیات برای مالک، `404` برای کاربر دیگر، دسترسی ادمین به جزئیات، `403` برای Origin نامعتبر.

### تست‌های اجرا نشده / شکاف
- تست E2E مرورگر (Playwright) اجرا نشد.
- Smoke test دستی مرورگر برای checkout UI انجام نشد (UI سبد هنوز به API سفارش متصل نشده).

## اجرای 1 — 2026-12-24

### نتایج
- `npm.cmd run typecheck` ✅ PASS
- `npm.cmd run lint` ✅ PASS
- `npm.cmd test` ✅ PASS (5 files, 88 tests)
- `npm.cmd run build` ✅ PASS

### تغییرات تست این اجرا
- اضافه شد: تست API برای مسدودسازی ثبت‌نام بیش از سقف مجاز از یک IP (`429`) در `tests/api-security.test.ts`.