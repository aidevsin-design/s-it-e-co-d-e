# AI Development Log

## اجرای 1 — 2026-12-24

### هدف
شروع چرخه توسعه خودکار: بررسی وضعیت واقعی، انتخاب یک اصلاح P1 امنیتی کم‌ریسک، تست، و ثبت مستندات پایه.

### شواهد بررسی
- ساختار پروژه و README بررسی شد.
- `docs/` وجود نداشت؛ ایجاد شد.
- baseline تست‌ها قبل از تغییر: typecheck PASS، lint PASS، vitest PASS (87 tests).

### تغییرات انجام‌شده
1. **Rate limit ثبت‌نام (P1 امنیتی)**
   - `lib/repositories/audit.ts`: اضافه شدن `countRecentAuditActionsByIp(...)` برای شمارش رویدادهای audit بر اساس IP و پنجره زمانی.
   - `app/api/auth/register/route.ts`: اعمال محدودیت 10 ثبت‌نام موفق در 60 دقیقه برای IP شناخته‌شده؛ در صورت عبور، ثبت `auth.register_blocked` و پاسخ `429`.
2. **هدرهای امنیتی پایه**
   - `next.config.ts`: افزودن `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `X-DNS-Prefetch-Control`, `Permissions-Policy`, `Strict-Transport-Security`.
3. **تست**
   - `tests/api-security.test.ts`: تست جدید برای مسدودسازی ثبت‌نام بیش از سقف از یک IP.
4. **مستندات حافظه پروژه**
   - ایجاد `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT_ROADMAP.md`, `docs/TEST_REPORT.md`, `docs/AI_DEVELOPMENT_LOG.md`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS
- `npm.cmd test` PASS (5 files, 88 tests)
- `npm.cmd run build` PASS

### مشکلات/ریسک‌های باز
- Rate limit IP-based به وجود IP معتبر وابسته است (پشت پروکسی باید x-forwarded-for درست ست شود).
- فاز 2 (سفارش/پرداخت/تحویل امن) هنوز پیاده نشده؛ سبد خرید فقط کلاینتی است.
- E2E مرورگر و smoke test دستی انجام نشد.

### تصمیم اجرای بعدی
پیاده‌سازی پایه فاز 2 با رویکرد امن و کم‌ریسک: migration + مدل `carts/cart_items/orders/order_items` (حداقل سفارش/آیتم‌ها)، APIهای محافظت‌شده برای سبد و ثبت سفارش "در انتظار پرداخت" (بدون درگاه واقعی)، و تست‌های API/یکپارچه. قبل از شروع، `npm.cmd run build` را هم اجرا کن.
## اجرای 2 — 2026-12-24

### هدف
پیاده‌سازی پایه امن فاز 2: مدل سفارش/آیتم سفارش + API ثبت/مشاهده سفارش (بدون درگاه پرداخت واقعی).

### شواهد بررسی
- خواندن docs/DEVELOPMENT_ROADMAP.md, docs/AI_DEVELOPMENT_LOG.md, docs/TEST_REPORT.md.
- baseline قبل از تغییر: typecheck PASS، lint PASS، test PASS (88 tests).

### تغییرات انجام‌شده
1. **Migration جدید DB**
   - lib/db/migrations.ts: افزودن 0002_orders_foundation برای orders و order_items + ایندکس‌ها و constraintهای وضعیت/مبالغ.
2. **Types/Validation**
   - lib/types.ts: افزودن OrderStatus, OrderItem, Order.
   - lib/validation/order.ts: schema ساخت سفارش (items[], quantity محدود، notes اختیاری).
3. **Repository سفارش**
   - lib/repositories/orders.ts: ساخت سفارش در تراکنش، خواندن محصولات منتشرشده، محاسبه مبلغ سمت سرور، ذخیره اسنپ‌شات آیتم، همگام‌سازی orders_count کاربر، لیست/جزئیات سفارش با کنترل مالکیت.
4. **API محافظت‌شده**
   - app/api/orders/route.ts: GET لیست سفارش‌های کاربر، POST ثبت سفارش (auth + CSRF/Origin + Zod + audit).
   - app/api/orders/[id]/route.ts: GET جزئیات سفارش (مالک یا ادمین).
5. **تست**
   - tests/orders.test.ts: تست‌های repo و API برای مسیر موفق، اعتبارسنجی، محصول نامعتبر/منتشرنشده، کنترل دسترسی.

### نتایج تست پس از تغییر
- npm.cmd run typecheck PASS
- npm.cmd run lint PASS
- npm.cmd test PASS (6 files, 92 tests)
- npm.cmd run build PASS

### مشکلات/ریسک‌های باز
- سبد خرید UI هنوز به API سفارش متصل نیست؛ checkout واقعی از UI انجام نمی‌شود.
- پرداخت، webhook، idempotency پرداخت، تحویل فایل/لایسنس و فاکتور رسمی هنوز پیاده نشده‌اند.
- قیمت سفارش در زمان ثبت از DB خوانده می‌شود (درست) اما کوپن/مالیات/ارز چندگانه/موجودی دیجیتال هنوز مدل نشده.

### تصمیم اجرای بعدی
اتصال CartDrawer/checkout UI به POST /api/orders برای کاربران واردشده: نمایش خطا/موفقیت، پاک‌سازی سبد بعد از ثبت سفارش موفق، و هدایت/نمایش وضعیت «در انتظار پرداخت» بدون ادعای پرداخت واقعی؛ سپس تست مناسب (واحد/یکپارچه یا E2E سبک در صورت امکان).

## اجرای 3 — 2026-12-25

### هدف
تکمیل تجربه سفارش در فاز ۲: شماره پیگیری خوانا، ثبت idempotent، صفحات «سفارش‌های من» و مدیریت سفارش‌ها (فهرست/جزئیات/لغو) در پنل ادمین — همچنان بدون ادعای پرداخت واقعی.

### شواهد بررسی
- baseline قبل از تغییر: typecheck PASS، lint PASS، test PASS (92 tests در 6 فایل)، build PASS.
- بررسی کد فعلی سفارش‌ها (`lib/repositories/orders.ts`, `app/api/orders/*`, `components/overlays/CartDrawer.tsx`)، پنل ادمین (`app/admin/*`, `AdminTopBar.tsx`, `AdminProductsManager.tsx`)، کانفیگ پیش‌فرض منوی پروفایل و i18n.
- مستندات `README.md` و `docs/*` بررسی و با واقعیت کد همگام شدند.

### تغییرات انجام‌شده
1. **Migration `0003_orders_tracking`**
   - `lib/db/migrations.ts`: sequence `order_number_seq` از ۱۰۰۱، ستون‌های `order_number` (backfill سفارش‌های قبلی + `NOT NULL` + ایندکس یکتا) و `idempotency_key` (ایندکس یکتا روی `user_id, idempotency_key` برای مقادیر غیرتهی).
2. **Repository و Types و Validation**
   - `lib/types.ts`: افزودن `orderNumber` به `Order`، انواع `OrderCustomer` و `AdminOrder`.
   - `lib/validation/order.ts`: افزودن `idempotencyKey` به `orderCreateSchema` و `orderCancelSchema` (`status: "cancelled"`).
   - `lib/repositories/orders.ts`: `createOrderForUser` اکنون `{ order, created }` برمی‌گرداند، شماره `KD-XXXXXX` تولید می‌کند و در تکرار idempotencyKey همان سفارش را برمی‌گرداند؛ افزودن `listOrdersForAdmin` (با اطلاعات مشتری و فیلتر وضعیت) و `cancelOrderAsAdmin` (فقط `pending_payment → cancelled`، خطای ۴۰۹ برای وضعیت دیگر).
3. **APIها**
   - `app/api/orders/route.ts`: پاسخ ۲۰۱ برای ساخت، ۲۰۰ با `replayed: true` برای تکرار، Audit Log فقط برای ساخت واقعی.
   - `app/api/admin/orders/route.ts`: `GET` فهرست سفارش‌ها فقط برای ادمین (فیلتر `status` و `limit`).
   - `app/api/admin/orders/[id]/route.ts`: `PATCH` لغو سفارش با بررسی Origin، RBAC ادمین، Zod، Audit Log `order.cancel` و پاسخ‌های ۴۰۰/۴۰۴/۴۰۹.
4. **صفحات و UI**
   - `app/orders/page.tsx` و `app/orders/[id]/page.tsx`: صفحات سرور با کنترل ورود/مالکیت و ریدایرکت به `/login?next=...`.
   - `components/orders/OrdersList.tsx`، `OrderDetail.tsx`، `order-utils.ts`: نمایش تاریخچه، جزئیات، وضعیت‌ها و پیام صادقانه «پرداخت آنلاین هنوز فعال نشده است».
   - `components/admin/AdminOrdersManager.tsx` + `app/admin/orders/page.tsx` + لینک «سفارش‌ها» در `AdminTopBar.tsx`: فهرست، جستجو، فیلتر وضعیت، جزئیات بازشو و لغو سفارش در انتظار پرداخت.
   - `components/overlays/CartDrawer.tsx`: ارسال `idempotencyKey` پایدار در تلاش مجدد، نمایش شماره سفارش در پیام موفقیت و هدایت به `/orders/[id]`.
   - `lib/default-config.ts`، `components/footer/SiteFooter.tsx`، `components/header/MobileMenu.tsx`، `lib/i18n.ts`: لینک «سفارش‌های من» و کلیدهای دوزبانه صفحات سفارش.
   - `app/catalog.css` و `app/mobile.css`: استایل صفحات سفارش مشتری و مدیریت سفارش‌ها + اصلاح wrap دکمه‌های حساب در منوی موبایل.
5. **تست و مستندات**
   - `tests/orders.test.ts`: ۴ تست جدید (مجموع ۸ تست) برای idempotency، شماره سفارش، لغو ادمین، RBAC/فیلتر API ادمین و Audit Log.
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS
- `npm.cmd run test` PASS (6 files, 96 tests)
- `npm.cmd run build` PASS
- HTTP smoke روی build تولیدی PASS (۲۳/۲۳ بررسی؛ جزئیات در `docs/TEST_REPORT.md`)
- بررسی migration روی داده قدیمی PASS (backfill `KD-001001`، sequence از ۱۰۰۲، شماره تکراری مسدود)

### مشکلات/ریسک‌های باز
- پرداخت واقعی، webhook امن، بازپرداخت، فاکتور رسمی و تحویل فایل/لایسنس هنوز پیاده نشده‌اند؛ وضعیت‌های `paid/failed/refunded` فقط در مدل/نمایش هستند و API فعلاً لغو `pending_payment` را پشتیبانی می‌کند.
- تکرار `idempotencyKey` با محتوای متفاوت همان سفارش اول را برمی‌گرداند (payload مقایسه/ذخیره نمی‌شود)؛ برای جلوگیری از سوءاستفاده باید در لایه پرداخت واقعی request fingerprint هم بررسی شود.
- سبد خرید هنوز DB-backed نیست و E2E مرورگری برای کلیک واقعی روی سبد/پنل ادمین وجود ندارد.
- پنل ادمین فقط ۲۰۰ سفارش آخر را بدون صفحه‌بندی سرور-side نشان می‌دهد (جستجو/فیلتر سمت کلاینت است).

### تصمیم اجرای بعدی
افزودن CI (typecheck/lint/test/build) و E2E Playwright برای مسیر خرید، و سپس طراحی adapter درگاه پرداخت با حالت پیش‌فرض غیرفعال + webhook امن و تست‌های شبیه‌ساز (بدون ادعای پرداخت واقعی)؛ یا شروع فاز ۳ (فروشندگان) بر اساس اولویت کسب‌وکار.

## اجرای 4 — 2026-12-25

### هدف
پایه فاز ۲ برای پرداخت: قرارداد adapter درگاه با حالت پیش‌فرض غیرفعال، مدل پایدار تراکنش/رویداد، مسیر webhook امن با تأیید امضا و ماشین حالت idempotent با تست provider شبیه‌ساز — بدون فعال‌کردن هیچ پرداخت واقعی یا شبیه‌سازی‌شده از مسیر عمومی؛ به‌همراه افزودن CI برای typecheck/lint/test/build.

### شواهد بررسی
- baseline قبل از تغییر: typecheck PASS، lint PASS، test PASS (6 فایل، 96 تست)، build PASS.
- بررسی `lib/db/migrations.ts` (الگوی migration افزایشی)، `lib/http/api.ts` (خواندن بدنه با سقف بایت)، `app/api/orders/*` و `app/api/admin/orders/*` (الگوی auth/CSRF/Audit)، `lib/repositories/orders.ts` (لغو سفارش و قفل تراکنش) و `lib/types.ts`.
- بررسی `node_modules/next/dist/docs` مربوط به Route Handlerها و `vitest.config.ts` / `.env.example` / `.gitignore`.

### تغییرات انجام‌شده
1. **Migration `0004_payments_foundation`**
   - `lib/db/migrations.ts`: جدول `payment_intents` (وضعیت `pending/paid/failed/cancelled`، `amount >= 0`، `currency`، `redirect_url`، `failure_reason`، `paid_at`، ایندکس‌های order/status، یکتایی `(provider, provider_reference)` و ایندکس یکتای جزئی `(order_id) WHERE status = 'pending'`) و جدول `payment_events` (یکتایی `(provider, event_id)`، `metadata JSONB`، ایندکس‌های intent/order).
2. **انواع و قرارداد پرداخت**
   - `lib/types.ts`: افزودن `PaymentIntentStatus`، `PaymentEventType`، `PaymentIntent` و `PaymentAvailability`.
   - `lib/payments/provider.ts`: `PaymentProvider`، خطاهای `PaymentUnavailableError` (`503`/`PAYMENT_DISABLED`) و `PaymentWebhookVerificationError` (`401`/`PAYMENT_WEBHOOK_REJECTED`)، provider غیرفعال `disabled`، registry و `getPaymentProvider`/`findPaymentProvider`/`getPaymentAvailability`. `PAYMENT_PROVIDER` تنظیم‌نشده یا ناشناخته هم به `disabled` برمی‌گردد.
3. **Repository و سرویس پرداخت**
   - `lib/repositories/payments.ts`: خواندن آخرین/تراکنش pending، `createPaymentIntentRecord` (قفل سفارش، بررسی مالکیت وضعیت/مبلغ، بازاستفاده از pending موجود، مدیریت تعارض یکتایی)، `applyPaymentEvent` idempotent (بررسی `eventId` تکراری، قفل به ترتیب «سفارش سپس تراکنش» هم‌راستا با `cancelOrderAsAdmin`، بررسی مبلغ/ارز، `paid` فقط از `pending` و سفارش `pending_payment`، `failed/cancelled` با باقی‌ماندن سفارش در `pending_payment`، ثبت رویداد در `payment_events`).
   - `lib/payments/service.ts`: `getOrderPaymentView`، `startOrderPaymentForUser` (بررسی مالکیت، غیرفعال‌بودن درگاه، ساخت intent با provider، اعتبارسنجی `providerReference` و `redirectUrl` امن http/https بدون اطلاعات ورود، تشخیص تعارض provider)، `normalizeVerifiedPaymentEvent` و `handlePaymentWebhook` (تأیید امضا توسط adapter، نرمال‌سازی رویداد، اعمال DB و ثبت Audit فقط برای رویداد تازه‌اعمال‌شده).
   - `lib/repositories/orders.ts`: `cancelOrderAsAdmin` در تراکنش، تراکنش‌های `pending` همان سفارش را هم `cancelled` می‌کند تا webhook دیرهنگام نتواند سفارش لغوشده را `paid` کند.
   - `lib/http/api.ts`: استخراج `readRequestBytes` و افزودن `readRawBody` (UTF-8 سخت‌گیرانه، سقف واقعی بایت، بدون اجبار Content-Type) برای webhook.
4. **APIها**
   - `app/api/orders/[id]/payment/route.ts`: `GET` وضعیت درگاه + آخرین تراکنش برای صاحب سفارش یا مدیر؛ `POST` شروع پرداخت فقط برای صاحب سفارش با `assertSameOrigin`، که در حالت فعلی صادقانه `503` (`PAYMENT_DISABLED`) و `payment` وضعیت درگاه را برمی‌گرداند و هیچ تراکنش/تغییر وضعیت/Audit ثبت نمی‌کند.
   - `app/api/payments/webhook/[provider]/route.ts`: `POST` server-to-server؛ شناسه provider با الگوی محدود، ناشناخته `404`، غیرفعال `503`، خواندن بدنه خام با سقف ۶۴KB و واگذاری به `handlePaymentWebhook`. خطاهای امضا/رویداد/نوشتن با کد و وضعیت مناسب پاسخ داده می‌شوند.
   - `app/api/orders/[id]/route.ts` و `GET /api/orders` بدون تغییر (تراکنش‌های داخل `GET /api/orders/[id]` هنوز در خروجی نیستند؛ نمایش وضعیت پرداخت در صورت نیاز از `GET /api/orders/[id]/payment`).
5. **CI و مستندات محیط**
   - `.github/workflows/ci.yml`: اجرای `npm ci`، `typecheck`، `lint`، `test`، `build` روی Node 22 برای push به `main` و pull requestها با `permissions: contents: read` و concurrency.
   - `.env.example`: مستندسازی `PAYMENT_PROVIDER=disabled` و رفتار صادقانه `503`/webhook.
6. **تست و مستندات**
   - `tests/payments.test.ts` (۱۱ تست جدید) و `tests/http-api.test.ts` (۲ تست جدید برای `readRawBody`).
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS (بدون هشدار)
- `npm.cmd run test` PASS (7 فایل، 109 تست؛ duration حدود 35.46s)
- `npm.cmd run build` PASS (با محیط تمیز مطابق CI)
- HTTP smoke پرداخت روی build تولیدی PASS (۱۶/۱۶؛ جزئیات در `docs/TEST_REPORT.md`)
- HTTP smoke رگرسیون سفارش‌ها PASS (۲۳/۲۳)
- `npm.cmd run db:migrate` روی `.data/pglite` PASS و بررسی وجود جدول‌های `payment_intents`/`payment_events` و چهار migration PASS

### مشکلات/ریسک‌های باز
- هیچ adapter واقعی درگاه پرداخت وجود ندارد و پرداخت همچنان در محیط عمومی غیرفعال است؛ `paid` شدن سفارش فقط با provider شبیه‌ساز تزریقی در تست‌های سطح سرویس بررسی شده است.
- در فراخوانی هم‌زمان `startOrderPaymentForUser` ممکن است دو intent خارجی نزد درگاه ساخته شود (یکی در DB ثبت و دیگری orphan می‌شود)؛ در اتصال درگاه واقعی باید از idempotency key درگاه استفاده و orphanها مدیریت شوند.
- `returnUrl` از `request.url` ساخته می‌شود؛ پیش از اتصال درگاه واقعی بهتر است origin از متغیر محیطی معتبر (مثلاً `APP_URL`) گرفته شود.
- رویداد بازپرداخت (`refunded`)، UI دکمه پرداخت، فاکتور رسمی و تحویل امن فایل/لایسنس هنوز پیاده نشده‌اند.
- گردش کار CI اضافه شده اما اولین اجرای آن روی GitHub Actions پس از push باید بررسی شود؛ E2E مرورگر (Playwright) هنوز وجود ندارد.
- در صورت تکرار `idempotencyKey` سفارش با payload متفاوت، همان سفارش اول برگردانده می‌شود (fingerprint ذخیره نمی‌شود).

### تصمیم اجرای بعدی
افزودن E2E Playwright برای مسیر «ورود → سبد → ثبت سفارش → سفارش‌های من → مدیریت/لغو» و سپس تحویل امن فایل/لایسنس/فاکتور (ادامه فاز ۲)؛ یا اتصال adapter واقعی درگاه با تنظیمات محیطی و UI پرداخت، یا شروع فاز ۳ (فروشندگان) بر اساس اولویت کسب‌وکار.

## اجرای 5 — 2026-12-25

### هدف
پایه تحویل امن فاز ۲: مدل `deliverables`، ساخت idempotent پس از پرداخت موفق، لینک دانلود موقت امضاشده (HMAC-SHA256 + انقضا)، API مالک/ادمین/دانلود با کنترل دسترسی و Audit Log، و نمایش تحویل‌ها در صفحه جزئیات سفارش — بدون UI آپلود واقعی و بدون فعال‌کردن پرداخت.

### شواهد بررسی
- baseline این نوبت: working tree روی commit `1e1e3b9` بود و تست‌های موجود ۷ فایل/۱۰۹ تست PASS بودند.
- بررسی مدل سفارش/پرداخت (`lib/repositories/orders.ts`، `lib/payments/service.ts`)، Route Handlerهای موجود، `lib/types.ts`، `components/orders/OrderDetail.tsx` و داده seed محصولات (delivery نوع `file`/`license`/`service`).

### تغییرات انجام‌شده
1. **Migration `0005_deliverables_foundation`**
   - `lib/db/migrations.ts`: جدول `deliverables` با نوع `file/license/service`، وضعیت `pending/available/delivered/revoked`، فیلدهای `file_path/license_key/service_note/expires_at/delivered_at`، ایندکس order/status و یکتایی `(order_id, product_id, type)`.
2. **دامنه تحویل**
   - `lib/types.ts`: انواع `DeliverableType/Status/Deliverable/DeliverableView`.
   - `lib/deliverables/signed-url.ts`: امضای HMAC-SHA256 با `DOWNLOAD_SIGNING_SECRET` (در production الزامی)، TTL پیش‌فرض ۱ ساعت، بررسی ثابت‌زمان و انقضا.
   - `lib/repositories/deliverables.ts`: `createDeliverablesForOrder` (فقط سفارش `paid`، idempotent)، list/get/attach/revoke/markDelivered با خطای دامنه `DeliverableWriteError`.
   - `lib/deliverables/service.ts`: نمای امن برای مالک/ادمین (پنهان‌کردن `filePath` خام و محتوای غیرقابل‌نمایش)، دانلود امن با بررسی امضا/انقضا/وضعیت تحویل/وضعیت سفارش و resolve مسیر داخل `DELIVERABLES_ROOT` (جلوگیری از traversal)، self-heal idempotent هنگام خواندن سفارش paid.
   - `lib/validation/deliverable.ts`: Zod برای `attach/revoke`.
3. **API و UI**
   - `GET /api/orders/[id]/deliverables` (مالک/ادمین)، `GET /api/deliverables/[id]/download?expires&token=` (لینک موقت امضاشده، Audit `deliverable.download`)، `PATCH /api/admin/deliverables/[id]` (ادمین + Origin + Audit).
   - `lib/payments/service.ts`: پس از `payment.paid` اعمال‌شده، ساخت deliverableها به‌صورت best-effort/idempotent.
   - `app/orders/[id]/page.tsx` و `components/orders/OrderDetail.tsx`: بخش «تحویل و دانلود» با نمایش وضعیت، لینک دانلود موقت، reveal/copy کلید لایسنس و توضیح سرویس؛ پیام صادقانه برای موارد pending.
   - `lib/i18n.ts` و `app/catalog.css`: کلیدهای دوزبانه و استایل deliverables.
4. **پیکربندی/تست/مستندات**
   - `.env.example`: `DELIVERABLES_ROOT` و `DOWNLOAD_SIGNING_SECRET`.
   - `tests/deliverables.test.ts` (۷ تست). به‌روزرسانی `README.md` و `docs/*`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS
- `npm.cmd run test` PASS (8 فایل، 116 تست)
- `npm.cmd run build` PASS (مسیرهای deliverables در خروجی دیده شدند)
- `npm.cmd run db:migrate` روی `.data/pglite` PASS (`0005_deliverables_foundation` اعمال شد)
- HTTP smoke deliverables روی build تولیدی PASS (۱۵/۱۵ بررسی؛ DB/فایل موقت، لینک امضاشده، tamper/revoke/ownership)

### مشکلات/ریسک‌های باز
- محتوای واقعی فایل/لایسنس هنوز توسط مدیر/سیستم منبع attach می‌شود؛ UI آپلود فایل و اتصال خودکار منبع واقعی وجود ندارد.
- دانلود لینک‌محور است (بدون نیاز به نشست) و این طراحی عمداً برای لینک موقت انتخاب شده؛ افشای لینک تا زمان انقضا یعنی دسترسی به فایل.
- revoke/refund خودکار و فاکتور رسمی پیاده نشده‌اند.
- درگاه واقعی پرداخت همچنان غیرفعال است (`PAYMENT_PROVIDER=disabled`)؛ CI workflow هنوز اجرای واقعی GitHub Actions ندارد؛ E2E Playwright وجود ندارد.

### تصمیم اجرای بعدی
UI/جریان ادمین برای attach/revoke deliverable (و در صورت نیاز آپلود امن فایل به `DELIVERABLES_ROOT`)، سپس فاکتور/رسید و اتصال adapter واقعی پرداخت + UI پرداخت؛ یا E2E Playwright برای مسیر خرید/سفارش.

## اجرای 6 — 2026-12-26

### هدف
تکمیل جریان مدیریت تحویل در پنل ادمین: آپلود امن فایل تحویل به `DELIVERABLES_ROOT` و پنل ادمین برای مدیریت تحویل‌های هر سفارش (فایل/کلید لایسنس/توضیح سرویس/لغو) — بدون فعال‌کردن پرداخت و بدون تغییر migrationها.

### شواهد بررسی
- baseline این نوبت: commit `a2d784b` با ۸ فایل تست و ۱۱۶ تست PASS.
- بررسی الگوهای موجود: `AdminOrdersManager.tsx` (ردیف expand شده سفارش)، `AdminProductsManager.tsx` (فرم/notice/busy)، `lib/http/api.ts` (خواندن بدنه با سقف واقعی بایت‌ها)، `lib/repositories/deliverables.ts` (`attachDeliverableContent` فقط `pending/available`)، `app/api/orders/[id]/deliverables/route.ts` و `tests/deliverables.test.ts`.

### تغییرات انجام‌شده
1. **HTTP multipart**
   - `lib/http/api.ts`: `assertMultipartContentType` و `readMultipartFormData` (بررسی Content-Type، خواندن streaming با سقف واقعی بایت‌ها/Content-Length و سپس پارس FormData با همان Content-Type؛ خطای ۴۰۰ برای بدنه خالی/نامعتبر).
2. **ذخیره‌سازی و سرویس آپلود**
   - `lib/deliverables/storage.ts`: `getDeliverablesRoot`، `resolveWithinRoot` (مسیر نسبی داخل ریشه؛ رد مسیر مطلق/خارج از ریشه/خود ریشه)، `sanitizeUploadFileName` (حذف مسیر/کنترلی/کاراکترهای غیرمجاز ویندوز/نام‌های رزرو، حفظ نام فارسی، سقف ۱۲۰ کاراکتر)، `isUploadPath`، `storeUploadedDeliverableFile` (ذخیره در `uploads/<deliverableId>/<16hex token>/<safeName>` با `flag: wx` و مسیر نسبی با `/` برای حمل‌پذیری)، `removeUploadedDeliverableFile` (حذف فایل و پوشه‌های خالی فقط داخل `uploads`).
   - `lib/deliverables/service.ts`: `buildFileDownloadResponse` با پشتیبانی RFC 5987 (`filename*` برای نام فارسی) و `uploadDeliverableFileAsAdmin` (فقط `type === "file"`، رد `revoked`/`delivered`، رد فایل خالی و بیش از ۲۵MB، ذخیره فایل، اتصال محتوا، حذف فایل آپلود قبلی پس از جایگزینی موفق و پاک‌سازی فایل جدید در صورت خطا).
3. **API و UI**
   - `app/api/admin/deliverables/[id]/upload/route.ts`: `POST` با `requireAdmin`، `assertSameOrigin`، `readMultipartFormData` (سقف ۲۶MB = ۲۵MB فایل + ۱MB سربار)، بررسی فیلد `file` (فایل واقعی/غیرخالی/سقف)، ذخیره و Audit `deliverable.upload` (بدون ثبت مسیر خام؛ فقط نام امن/حجم/وضعیت). خطاهای دامنه با کد (`FILE_EMPTY`, `FILE_TOO_LARGE`, `DELIVERABLE_NOT_FILE`, `DELIVERABLE_REVOKED`, `DELIVERABLE_DELIVERED`).
   - `components/admin/AdminDeliverablesPanel.tsx`: دریافت فهرست از `GET /api/orders/[id]/deliverables`؛ برای `file` فرم آپلود + دکمه آزمایش لینک دانلود مشتری (با `window.confirm` چون تحویل را `delivered` ثبت می‌کند)؛ برای `license` ورودی کلید و ذخیره؛ برای `service` textarea توضیح و ذخیره؛ دکمه «لغو تحویل» با تأیید؛ وضعیت‌ها و پیام‌های صادقانه (`pending/available/delivered/revoked`)؛ پس از هر عمل فهرست بی‌صدا به‌روزرسانی می‌شود و در حالت خطا/موفقیت notice نشان می‌دهد.
   - `components/admin/AdminOrdersManager.tsx`: رندر `AdminDeliverablesPanel` در جزئیات باز شده هر سفارش + توضیح در سربرگ.
   - `app/catalog.css`: استایل‌های `.ad-*` (پنل، لیست، وضعیت‌ها، فرم‌ها، دکمه لغو) و واکنش‌گرایی موبایل؛ حذف استایل بی‌استفاده لینک دانلود قبلی.
4. **تست/پیکربندی/مستندات**
   - `tests/http-api.test.ts` (۵ تست جدید، مجموع ۲۰) و `tests/deliverables.test.ts` (۷ تست جدید، مجموع ۱۴): آپلود، دانلود، جایگزینی، لغو، helperهای storage، محدودیت‌های سرویس و multipart.
   - `.env.example`: توضیح مسیر `uploads` و سقف ۲۵MB.
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS (بدون خطا/هشدار)
- `npm.cmd run test` PASS (۸ فایل، ۱۲۸ تست)
- `npm.cmd run build` PASS (مسیر `/api/admin/deliverables/[id]/upload` در خروجی دیده شد)
- `npm.cmd run db:migrate` روی `.data/pglite` PASS (بدون migration جدید)
- HTTP smoke روی build تولیدی PASS — ۳۸/۳۸ بررسی (قوانین آپلود، آپلود/دانلود امضاشده/تحویل/لغو، نمایش در صفحات، غیرفعال‌بودن پرداخت؛ جزئیات در `docs/TEST_REPORT.md`)

### مشکلات/ریسک‌های باز
- دانلود با لینک موقت همچنان بدون نشست است؛ هر کس لینک را تا انقضا داشته باشد می‌تواند فایل را دانلود کند (طراحی عمدی). باز کردن لینک توسط ادمین نیز تحویل را `delivered` ثبت می‌کند؛ در UI با تأیید صریح و راهنما شفاف شده است.
- آپلود فایل در حافظه (پس از سقف ۲۵MB) بافر و سپس روی دیسک نوشته می‌شود؛ برای فایل‌های بزرگ‌تر باید streaming مستقیم به دیسک اضافه شود.
- جایگزینی فایل/اتصال لایسنس در سطح دیتابیس و فایل غیراتمیک است (در صورت خطای بین ذخیره فایل و ثبت DB، فایل جدید حذف می‌شود؛ حذف فایل قبلی best-effort است).
- منبع خودکار فایل/لایسنس، فاکتور/رسید، اعلان‌ها، revoke خودکار روی بازپرداخت و UI پرداخت همچنان وجود ندارد؛ درگاه واقعی غیرفعال است.
- E2E مرورگر (Playwright) و اجرای واقعی CI روی GitHub Actions هنوز بررسی نشده‌اند.

### تصمیم اجرای بعدی
فاکتور/رسید و اعلان‌ها، یا اتصال adapter واقعی درگاه پرداخت + UI پرداخت؛ یا E2E Playwright برای مسیر خرید/سفارش/مدیریت تحویل؛ یا شروع فاز ۳ (فروشندگان) بر اساس اولویت کسب‌وکار.

## اجرای 7 — 2026-12-26

### هدف
افزودن پیش‌فاکتور/رسید پرداخت داخلی قابل چاپ برای سفارش در `/orders/[id]/invoice` (فقط صاحب سفارش یا مدیر) با داده واقعی سفارش/مشتری/تراکنش `paid`، بدون فعال‌کردن پرداخت و بدون migration جدید.

### شواهد بررسی
- baseline این نوبت: commit `f85726d` (اجرای ۶) با ۸ فایل تست و ۱۲۸ تست PASS.
- بررسی الگوهای موجود: `components/orders/OrderDetail.tsx`، `components/orders/order-utils.ts`، `app/orders/[id]/page.tsx`، `components/admin/AdminOrdersManager.tsx`، `lib/types.ts` (`Order`/`OrderItem`/`OrderCustomer`/`PaymentIntent`)، `lib/repositories/orders.ts`، `lib/repositories/payments.ts`، `lib/i18n.ts`، `app/catalog.css` و `tests/payments.test.ts`/`tests/deliverables.test.ts`.

### تغییرات انجام‌شده
1. **دسترسی داده و ماژول صورتحساب**
   - `lib/repositories/orders.ts`: افزودن `getOrderCustomer(orderId)` (join سفارش با کاربر؛ فقط `id`/`name`/`email`/`phone`؛ در صورت نبود سفارش `null`).
   - `lib/repositories/payments.ts`: افزودن `getPaidPaymentIntentForOrder(orderId)` (فقط تراکنش `status = 'paid'` همان سفارش با ترتیب `paid_at DESC`؛ تراکنش‌های ناموفق/جدیدتر جای آن را نمی‌گیرند).
   - `lib/orders/invoice.ts` (جدید): `formatInvoiceNumber` (شماره پایدار `KD-001001` → `INV-001001`؛ fallback پاک‌سازی‌شده حداکثر ۲۴ نویسه یا `INV-UNASSIGNED`)، `buildOrderInvoice` (سفارش `paid` → `kind: "receipt"` و بقیه → `kind: "proforma"`؛ اطلاعات پرداخت فقط برای رسید و فقط از تراکنش `paid` متعلق به همان سفارش با فیلدهای `provider`/`providerReference`/`amount`/`currency`/`paidAt`؛ پاک‌سازی/محدودسازی طول متن‌ها؛ یادداشت تا ۱۰۰۰ نویسه) و `getOrderInvoiceForActor` (فقط مالک یا مدیر؛ در غیر این صورت `null`).
2. **صفحه، دسترسی و UI**
   - `app/orders/[id]/invoice/page.tsx` (جدید): `force-dynamic`، متادیتای `robots: { index: false, follow: false }`؛ مهمان → `redirect` به `/login?next=/orders/<id>/invoice`؛ شناسه نامعتبر/ناموجود/غیرمالک → `notFound()`؛ رندر `SiteHeader` + `OrderInvoiceView` + `SiteFooter`.
   - `components/orders/OrderInvoiceView.tsx` (جدید): نمای سند با عنوان پیش‌فاکتور/رسید، وضعیت سفارش، شماره سند/سفارش/تاریخ‌ها، فروشنده/خریدار، جدول اقلام (تعداد، قیمت واحد، جمع، نوع تحویل)، جمع اقلام/تخفیف/مبلغ کل، بخش اطلاعات پرداخت یا پیام صادقانه نبود پرداخت، یادداشت سفارش، یادآوری «سند خودکار/صورتحساب داخلی، نه فاکتور مالیاتی رسمی» و دکمه «چاپ / ذخیره PDF» با `window.print()`.
   - `components/orders/OrderDetail.tsx`: افزودن لینک «مشاهده رسید پرداخت» (سفارش `paid`) یا «مشاهده پیش‌فاکتور» (سایر وضعیت‌ها) به `/orders/[id]/invoice`.
   - `components/admin/AdminOrdersManager.tsx`: افزودن لینک «مشاهده صورتحساب (رسید / پیش‌فاکتور)» در جزئیات باز شده سفارش (تب جدید با `rel="noopener noreferrer"`).
   - `lib/i18n.ts`: افزودن ۳۰ کلید `orders.invoice.*` در هر دو دیکشنری `fa` و `en` با ترتیب یکسان.
   - `app/catalog.css`: استایل‌های `.s-invoice-*` و `.ao-invoice-link`، قواعد موبایل و بلوک `@media print` (پنهان‌کردن هدر/فوتر/ابزار چاپ، بازنشانی رنگ/سایه/حاشیه برای چاپ تمیز، جلوگیری از شکستن ردیف‌ها/بلوک‌ها بین صفحات).
3. **تست/مستندات**
   - `tests/invoice.test.ts` (جدید، ۹ تست): تست‌های خالص `formatInvoiceNumber`/`buildOrderInvoice` و تست‌های PGlite واقعی (`getOrderCustomer`، دسترسی مالک/مدیر/غیرمالک، چرخه provider شبیه‌ساز ناموفق→موفق، سفارش لغوشده، سفارش `paid` بدون تراکنش).
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS (بدون خطا/هشدار)
- `npm.cmd run test` PASS (۹ فایل، ۱۳۷ تست)
- `npm.cmd run build` PASS (مسیر `/orders/[id]/invoice` در خروجی دیده شد)
- `npm.cmd run db:migrate` روی `.data/pglite` PASS (بدون migration جدید)
- HTTP smoke روی build تولیدی PASS — ۴۰/۴۰ بررسی (هدایت مهمان، کنترل دسترسی مالک/غیرمالک/مدیر، تفکیک پیش‌فاکتور/رسید، نمایش داده واقعی، عدم افشای `redirect_url`/`failure_reason`/تراکنش ناموفق، `noindex`/`no-store`، لینک‌ها در صفحه سفارش، غیرفعال‌بودن پرداخت؛ جزئیات در `docs/TEST_REPORT.md`)

### مشکلات/ریسک‌های باز
- چاپ واقعی/ذخیره PDF فقط از پنجره چاپ مرورگر (`window.print()`) انجام می‌شود؛ خروجی PDF سمت سرور یا قالب چاپی تضمین‌شده در همه مرورگرها/فونت‌ها آزمایش مرورگری نشده است.
- این سند «صورتحساب داخلی» است و فاکتور مالیاتی رسمی (شماره اقتصادی/امضای دیجیتال) محسوب نمی‌شود؛ فاکتور رسمی همچنان پیاده نشده است.
- شماره سند مشتق از شماره سفارش است (پایدار و بدون شمارنده جداگانه)؛ در صورت نیاز به شمارنده رسمی اسناد مالی، ماژول باید گسترش یابد.
- منبع خودکار فایل/لایسنس، اعلان/ایمیل، revoke خودکار روی بازپرداخت، رویداد refund و UI پرداخت همچنان وجود ندارد؛ درگاه واقعی غیرفعال است.
- E2E مرورگر (Playwright) و اجرای واقعی CI روی GitHub Actions هنوز بررسی نشده‌اند.

### تصمیم اجرای بعدی
پنل UI وضعیت پرداخت صادقانه در صفحه سفارش (نمایش `disabled` و آمادگی برای درگاه فعال آینده)، اعلان‌ها/ایمیل، اتصال adapter واقعی درگاه پرداخت، E2E Playwright برای مسیر خرید/سفارش/صورتحساب/مدیریت تحویل، اتصال خودکار منبع فایل/لایسنس، یا شروع فاز ۳ (فروشندگان).

## اجرای 8 — 2026-12-27

### هدف
تکمیل تجربه کاربری و مدیریتی فاز ۲ همراه با بهبود ظاهر: داشبورد مدیریت با آمار واقعی در `/admin` (انتقال ویرایشگر هدر به `/admin/header`)، پنل وضعیت پرداخت صادقانه و لغو سفارش توسط خریدار در صفحه سفارش، صفحه عمومی ابزارها `/tools`، و بهبودهای تم/هدر/صفحه اصلی — بدون فعال‌کردن درگاه واقعی پرداخت و بدون migration جدید.

### شواهد بررسی
- baseline این نوبت: commit `279af33` (اجرای ۷) با ۹ فایل تست و ۱۳۷ تست PASS.
- بررسی کد فعلی: `app/admin/page.tsx`، `components/admin/AdminTopBar.tsx`، `app/orders/[id]/page.tsx`، `components/orders/OrderDetail.tsx`، `lib/payments/service.ts` (helper `isSafePaymentRedirectUrl`)، `lib/repositories/orders.ts` (`cancelOrderAsAdmin`)، `lib/theme.ts`، `lib/default-config.ts`، `components/home/HomePage.tsx` و CSSهای هدر/کاتالوگ/گلوبال.

### تغییرات انجام‌شده
1. **داشبورد مدیریت و انتقال ویرایشگر هدر**
   - `lib/repositories/admin-dashboard.ts` (جدید): `getAdminDashboardStats()` با ۷ کوئری موازی read-only — محصولات به تفکیک وضعیت، کل سفارش‌ها، سفارش‌ها به تفکیک وضعیت، درآمد و تعداد سفارش‌های `paid`، سفارش‌های ۳۰ روز اخیر، ۸ سفارش آخر با نام مشتری (`LEFT JOIN users`) و تعداد کاربران؛ بدون هیچ فیلد حساسی مانند رمز.
   - `components/admin/AdminDashboard.tsx` (جدید): داشبورد RTL با کارت‌های آماری (درآمد `paid` و تعداد، کل سفارش‌ها و ۳۰ روز اخیر، محصولات منتشرشده/پیش‌نویس/آرشیو، کاربران)، نوارهای تفکیک وضعیت سفارش‌ها، خلاصه محصولات و جدول ۸ سفارش آخر با لینک «جزئیات» به `/orders/{id}/invoice`.
   - `app/admin/page.tsx`: نمایش `AdminDashboard` با `getAdminDashboardStats()` و متادیتای «داشبورد مدیریت»؛ `app/admin/header/page.tsx` (جدید): انتقال ویرایشگر هدر قبلی به `/admin/header` (زیر همان layout محافظت‌شده ادمین).
   - `components/admin/AdminTopBar.tsx`: لینک «داشبورد» برای `/admin` و لینک جدید «هدر سایت» برای `/admin/header` با منطق active؛ `app/admin.css`: استایل `.ad-*` داشبورد و نقاط شکست ۱۱۰۰/۶۴۰ پیکسل.
2. **پنل وضعیت پرداخت و لغو سفارش توسط خریدار**
   - `lib/payments/panel.ts` (جدید): `buildOrderPaymentPanelView` نمای امن پنل را فقط با `availability` و فیلدهای مجاز آخرین تراکنش (`status/provider/amount/currency/createdAt` و `paidAt` فقط برای `paid`) می‌سازد؛ `redirectUrl`/`failureReason`/`providerReference`/شناسه تراکنش حذف می‌شوند؛ `canPay` فقط وقتی درگاه فعال و سفارش `pending_payment` باشد true است؛ داده نامعتبر/منفی به `null`/غیرفعال تبدیل می‌شود.
   - `lib/payments/url.ts` (جدید): انتقال `isSafePaymentRedirectUrl` (فقط `http(s)`، حداکثر ۲۰۰۰ نویسه، بدون اطلاعات ورود) و import/re-export در `lib/payments/service.ts` بدون تغییر رفتار.
   - `components/orders/OrderPaymentPanel.tsx` (جدید): برای سفارش `paid` پیام موفقیت + خلاصه امن تراکنش `paid`؛ برای `pending_payment` آخرین تلاش + دکمه «پرداخت آنلاین» (تا فعال‌نبودن درگاه `disabled` با `data-payment-disabled="true"` و پیام صادقانه؛ در صورت فعال‌بودن `POST /api/orders/[id]/payment` و ریدایرکت فقط با `isSafePaymentRedirectUrl`)؛ برای سایر وضعیت‌ها پیام عدم امکان پرداخت. خطای ۴۰۱ → هدایت به ورود.
   - `components/orders/OrderCancelButton.tsx` (جدید): لغو درجا با تأیید دو مرحله‌ای برای سفارش `pending_payment`؛ `POST /api/orders/[id]/cancel`؛ مدیریت ۴۰۱/۴۰۴/۴۰۹ و `router.refresh()`.
   - `lib/repositories/orders.ts`: استخراج هسته مشترک `cancelPendingOrder(orderId, { userId?, reason })` و افزودن `cancelOrderForUser(orderId, userId)` در کنار `cancelOrderAsAdmin`؛ هر دو فقط `pending_payment → cancelled`، تراکنش‌های `pending` همان سفارش را لغو می‌کنند و دلیل لغو خریدار «سفارش توسط خریدار لغو شد.» است.
   - `app/api/orders/[id]/cancel/route.ts` (جدید): `POST` با `requireUser` (۴۰۱)، `assertSameOrigin` (۴۰۳)، شناسه نامعتبر (۴۰۰)، غیرمالک/ناموجود (۴۰۴)، وضعیت غیرمجاز (۴۰۹)، پاسخ `{ ok: true, order }` با `Cache-Control: no-store` و Audit Log `order.cancel` با `actorId` خریدار و `metadata.cancelledBy: "customer"`.
   - `app/orders/[id]/page.tsx` و `components/orders/OrderDetail.tsx`: ساخت `paymentPanel` از داده واقعی DB و جایگزینی پیام ثابت قدیمی با `OrderPaymentPanel` + نمایش `OrderCancelButton` فقط در `pending_payment`.
   - `lib/i18n.ts`: افزودن کلیدهای دوزبانه `orders.paymentPanel.*` و `orders.cancel.*`؛ `app/catalog.css`: استایل‌های `.s-payment-*` و `.s-cancel-order*`.
3. **صفحه ابزارها و ناوبری**
   - `app/tools/page.tsx` و `components/tools/ToolsPage.tsx` (جدید): کاتالوگ عمومی ۸ ابزار در ۴ دسته (هوش مصنوعی/تصویر/متن/سایت) با جستجو و فیلتر دسته؛ ۳ ابزار `tts`/`seo`/`automation` به محصولات واقعی لینک دارند و ۵ ابزار دیگر صادقانه «به‌زودی» هستند؛ پیش‌نمایش گفت‌وگو با «دستیار کُدرا» ایستا و بدون اتصال مدل است.
   - `lib/default-config.ts`: آیتم ناوبری `nav-tools` («ابزارها»/«Tools»، `/tools`، برچسب «جدید») پیش از `nav-automation`؛ `app/catalog.css`: استایل `.tl-*`.
4. **تم، هدر و صفحه اصلی**
   - `lib/theme.ts`: دو پریست جدید `violet` و `graphite`.
   - `components/home/HomePage.tsx`: کامپوننت `RotatingText` با ۵ عبارت چرخان (۲۶۰۰ms، محترم به `prefers-reduced-motion`) و چیدمان جدید هیرو؛ `app/home.css` استایل مربوطه.
   - `app/globals.css`: اولویت فونت‌های متغیر Vazirmatn/JetBrains Mono، پس‌زمینه محیطی متحرک ملایم (`body::before/::after`) با غیرفعال‌شدن در کاهش حرکت.
   - `app/header.css` و `app/header-parts.css`: فشرده‌سازی فاصله‌های ناوبری/مگا‌منو/جستجو، مخفی‌کردن توضیحات مگا‌منو و نقاط شکست ۱۲۸۰/۱۱۲۰؛ `app/storefront.css`: اصلاح فاصله نوار بالا.
5. **تست و مستندات**
   - `tests/orders.test.ts`: افزودن describe «admin dashboard stats» (آمار قبل/بعد از سفارش `pending` و سفارش `paid` با SQL، سازگاری جمع محصولات، سقف ۸ سفارش آخر، نبود `password` در خروجی) — مجموع ۹ تست.
   - `tests/order-payment-cancel.test.ts` (جدید، ۹ تست): تست‌های خالص `buildOrderPaymentPanelView` (فیلدهای مجاز/عدم افشای اسرار/`canPay`/`paidAt` فقط برای `paid`/داده نامعتبر)، لغو خریدار در repository و API (مالکیت، ۴۰۱/۴۰۳/۴۰۰/۴۰۴/۴۰۹، `no-store`، Audit یک‌بار با `cancelledBy: "customer"`، لغو تراکنش `pending`، عدم امکان شروع پرداخت پس از لغو)، و پنل با داده واقعی (غیرفعال → تراکنش `pending` → webhook پرداخت موفق → `paid` بدون افشای اسرار).
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm.cmd run typecheck` PASS
- `npm.cmd run lint` PASS (بدون خطا/هشدار)
- `npm.cmd run test` PASS (۱۰ فایل، ۱۴۷ تست؛ duration حدود ۵۹ ثانیه)
- `npm.cmd run build` PASS (نتایج دقیق در `docs/TEST_REPORT.md`)
- بدون migration جدید (هر ۵ migration قبلی بدون تغییر).

### مشکلات/ریسک‌های باز
- درگاه واقعی پرداخت همچنان متصل نیست (`PAYMENT_PROVIDER=disabled`) و دکمه «پرداخت آنلاین» عمداً غیرفعال است؛ هیچ مسیر عمومی سفارشی را `paid` نمی‌کند. رویداد `refund`/بازپرداخت و revoke خودکار تحویل هنوز پیاده نشده‌اند.
- صفحه `/tools` عمدتاً نمایشی است: ۵ ابزار «به‌زودی» و پیش‌نمایش دستیار ایستا هستند و متن‌ها به i18n متصل نیستند. داشبورد مدیریت هم فقط فارسی است و مبلغ را با «تومان» قالب‌بندی می‌کند (بدون توجه به ارز سفارش)؛ لینک «جزئیات» سفارش‌های اخیر به صورتحساب مشتری می‌رود نه پنل ادمین.
- برای داشبورد، صفحه ابزارها، پریست‌های تم، تیتر چرخان و تغییرات هدر/هیرو تست مرورگری/بصری وجود ندارد؛ فقط منطق سمت سرور (آمار، پنل، لغو) تست واحد/یکپارچه دارد.
- `app/globals.css` رنگ پس‌زمینه محیطی دوم را ثابت (`#6D4DE3`) دارد و با همه پریست‌ها هماهنگ نمی‌شود؛ در `app/admin.css` برخی قواعد `.ad-status-badge.tone-*` تکراری‌اند و در `app/catalog.css` استایل `.is-cancelled` برای وضعیت تراکنش لغوشده تعریف نشده است.
- CI روی GitHub Actions و E2E مرورگر (Playwright) هنوز اجرا/پیاده نشده‌اند.

### تصمیم اجرای بعدی
افزودن E2E Playwright برای مسیر «ورود → سبد → ثبت سفارش → سفارش‌های من → پنل پرداخت/لغو خریدار → صورتحساب/چاپ → داشبورد/مدیریت/تحویل» (زیرساخت `playwright-core` موجود است)، سپس اتصال adapter واقعی درگاه پرداخت با حفظ حالت غیرفعال پیش‌فرض، یا تکمیل i18n/عملکرد واقعی صفحه ابزارها و اعلان‌ها.

## اجرای 9 — 2026-12-28

### هدف
تکمیل فضای کاری ابزارها در `/tools` با الهام واقعی از رابط سایدبار دستیار هوش مصنوعی مرجع (سایدبار ابزارها/گفتگو، «گفتگوی جدید»، بخش «بیشتر»، خوش‌آمد و پیشنهادهای شروع گفتگو، کارت‌های ابزار تصویری شامل مدل «نوبانانا خودکار»، قالب‌های آماده) با حفظ کامل صداقت محصول: هیچ مدل/سرور واقعی، پاسخ ساختگی یا ادعای عملکرد جعلی اضافه نشود؛ به‌همراه تست خالص، بررسی مرورگری، مستندات و push کارهای قبلی.

### شواهد بررسی
- baseline این نوبت: commit `77f6349` (اجرای ۸) که ابتدا به `origin/main` push شد؛ ۱۰ فایل تست و ۱۴۷ تست PASS (طبق گزارش اجرای ۸).
- بررسی کد فعلی: `components/tools/ToolsPage.tsx` (نسخه ساده کاتالوگ)، `app/tools/page.tsx`، `app/catalog.css` (بلوک `.tl-*`)، `app/layout.tsx`، `lib/default-config.ts` و `docs/*`.
- محدودیت‌های محیط: `npm` در PATH شل نبود؛ اجرای npm از طریق `C:\Progra~1\nodejs\node.exe C:\Progra~1\nodejs\node_modules\npm\bin\npm-cli.js` انجام شد و مسیر `C:\Program Files\nodejs` قبلاً به PATH کاربر اضافه شده بود.

### تغییرات انجام‌شده
1. **ماژول خالص کاتالوگ و قالب‌های ابزار**
   - `lib/tools/catalog.ts` (جدید): انواع `ToolCategoryId`/`ToolCatalogItem`/`ToolTemplate`/`TemplateIconKey`؛ ثابت‌های `TOOL_CATEGORIES` (۵ دسته)، `TOOLS` (۸ ابزار: ۳ ابزار تصویری برجسته `image-gen` با مدل «نوبانانا خودکار»، `image-upscale`، `image-remove-bg`، دستیار و خلاصه‌ساز «به‌زودی»، و ۳ ابزار واقعی `tts`/`seo`/`automation` با `href`)، `TOOL_TEMPLATES` (۴ قالب آماده با متن شروع)، `PROMPT_SUGGESTIONS` (۴ پیشنهاد شروع گفتگو).
   - توابع خالص `normalizeToolsQuery` (تبدیل ی/ك عربی، حذف نیم‌فاصله/نشانه‌های جهت، trim و فشرده‌سازی فاصله‌ها)، `filterTools` (فیلتر دسته + جستجو در عنوان/توضیح/مدل/برچسب وضعیت «آماده»/«به‌زودی» بدون تغییر ورودی) و `countToolsByCategory`.
2. **بازطراحی صفحه ابزارها**
   - `components/tools/ToolsPage.tsx`: بازنویسی کامل به فضای کاری دو‌ستونه الهام‌گرفته از سایدبار مرجع: سایدبار چسبان با برند «ابزارها / کُدرا»، سوییچ «ابزارها/گفتگو»، دکمه «گفتگوی جدید»، ناوبری دسته‌بندی‌ها با شمارنده و منوی کشویی «بیشتر» (قالب‌های آماده، کاتالوگ ابزارها، درباره این پیش‌نمایش، محصولات هوش مصنوعی، همه محصولات).
   - پنل اصلی: بنر خوش‌آمد «سلام 👋 امروز چطور می‌تونم کمکت کنم؟» + پیشنهادهای شروع گفتگو؛ بخش «ابزارهای تصویری» با ۳ کارت گرافیکی (تولید تصویر با نشان «نوبانانا خودکار»، بزرگ‌نمایی تصویر با «۲× تا ۴×»، حذف پس‌زمینه با «PNG شفاف»)؛ بخش «قالب‌های آماده» با ۴ کارت و دکمه «استفاده از قالب»؛ کاتالوگ ابزارها با جستجو (و دکمه پاک‌کردن/حالت خالی)، فیلتر دسته و کارت‌های «آماده» (لینک واقعی) یا «به‌زودی»؛ نوار شفافیت «درباره این پیش‌نمایش».
   - نمای «گفتگو»: خوش‌آمد، پیشنهادها، composer قابل تایپ با پیام دائمی «ارسال به مدل هنوز فعال نیست»؛ ارسال یا کلیک روی پیشنهاد/قالب/کارت «به‌زودی» فقط یک پیام شفاف در نوار `role="status"` نشان می‌دهد و هیچ پاسخ/خروجی ساختگی اضافه نمی‌شود. انتخاب قالب متن شروع را در composer قرار می‌دهد و اسکرول را به ابتدای فضای کاری می‌برد (`focusWorkspace` + `scroll-margin-top`).
   - `app/tools.css` (جدید، import در `app/layout.tsx`): تمام استایل `.tl-*` با متغیرهای طراحی (سازگار با تم تاریک)، گرادینت‌های CSS برای کارت‌های تصویری (بدون تصویر جعلی)، حالت‌های focus/active، واکنش‌گرایی ۱۱۸۰/۱۰۲۰/۷۶۰/۵۶۰ و `prefers-reduced-motion`.
   - `app/catalog.css`: حذف بلوک قدیمی `.tl-*` برای جلوگیری از تعارض.
3. **تست، بررسی UI و مستندات**
   - `tests/tools-catalog.test.ts` (جدید، ۱۰ تست): یکپارچگی/صداقت داده‌ها (`href` فقط برای `ready`، ویژگی‌های سه ابزار تصویری، سازگاری شمارش دسته‌ها، قالب‌ها/پیشنهادها) و تست‌های `normalizeToolsQuery`/`filterTools`.
   - بررسی HTTP smoke روی build تولیدی (۲۹/۲۹) و بررسی UI با Chromium headless + `playwright-core` در دسکتاپ/موبایل/تم تاریک (۳۰/۳۰) شامل فیلتر/جستجو، سوییچ ابزارها/گفتگو، قالب‌ها، composer، منوی «بیشتر»، عدم سرریز افقی و نبود پاسخ ساختگی — جزئیات در `docs/TEST_REPORT.md`.
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm run typecheck` PASS
- `npm run lint` PASS (بدون خطا/هشدار)
- `npm test` PASS (۱۱ فایل، ۱۵۷ تست؛ فایل جدید ۱۰ تست)
- `npm run build` PASS (مسیر `/tools` در خروجی build)
- HTTP smoke روی `next start` تولیدی PASS — ۲۹/۲۹
- بررسی UI مرورگری (Chromium headless، اسکریپت موقت) PASS — ۳۰/۳۰
- بدون migration جدید؛ پرداخت همچنان عمداً غیرفعال.

### مشکلات/ریسک‌های باز
- هیچ مدل هوش مصنوعی/سرویس تولید تصویر/خلاصه‌ساز واقعی متصل نیست؛ ۵ ابزار «به‌زودی»، دستیار گفتگو، پیشنهادها و قالب‌ها صرفاً پیش‌نمایش رابط هستند و ارسال پیام واقعی/ذخیره تاریخچه انجام نمی‌شود.
- متن‌های `/tools` فقط فارسی‌اند و به i18n دوزبانه متصل نشده‌اند.
- بررسی UI مرورگری در مخزن/CI به‌صورت تست E2E ثبت نشده است (اسکریپت موقت بود)؛ اجرای واقعی GitHub Actions هنوز تأیید نشده است.
- در کنسول مرورگر یک پاسخ ۴۰۴ برای یک منبع ایستا (به احتمال زیاد `favicon.ico`) دیده شد که به منطق `/tools` مربوط نیست و در این اجرا تغییر داده نشد.

### تصمیم اجرای بعدی
ثبت E2E Playwright واقعی در مخزن/CI (شامل ابزارها و مسیر خرید/سفارش/مدیریت)، یا اتصال یک adapter واقعی درگاه پرداخت با حفظ پیش‌فرض غیرفعال، یا افزودن i18n و اعلان‌ها؛ در صورت اولویت محصول، اتصال واقعی یکی از ابزارهای «به‌زودی» با API و UI صادقانه.

## اجرای 10 — 2026-12-28

### هدف
افزودن کتابخانه «اتصال‌ها و MCP» به فضای کاری `/tools` بر اساس فهرست مرجع ارائه‌شده (ElevenLabs، Miro، Gmail، Google Drive/Sheets/Calendar، Linear، Notion، Stripe، Sentry، Atlassian، Asana و ۲۵ سرویس MCP دیگر) با حفظ کامل صداقت محصول: هیچ OAuth، حساب خارجی، کلید API، کلاینت MCP یا اتصال واقعی پیاده نشود و همه موارد صریحاً پیش‌نمایش/«به‌زودی» بمانند.

### شواهد بررسی
- baseline این نوبت: commit `1ede935` (اجرای ۹) روی `origin/main` تمیز؛ ۱۱ فایل تست و ۱۵۷ تست PASS؛ سرور توسعه روی پورت ۳۰۰۰ در حال اجرا بود.
- بررسی کد فعلی: `components/tools/ToolsPage.tsx` (نماهای `tools`/`chat`)، `lib/tools/catalog.ts`، `app/tools.css` و `tests/tools-catalog.test.ts`.
- فهرست مرجع شامل ۳۷ سرویس بود: ۳ مورد نمونه با وضعیت «اضافه شده» (ElevenLabs/Miro/Gmail)، ۹ مورد محبوب با «اضافه کردن» (Google Drive/Sheets/Calendar، Linear، Notion، Stripe، Sentry، Atlassian، Asana) و ۲۵ مورد در جدول «همه MCPها» (از 21st.dev Magic تا CB Insights). دو مورد Base44 و Candid در مرجع توضیح «—» داشتند و در داده با جمله صادقانه «توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.» جایگزین شدند.

### تغییرات انجام‌شده
1. **ماژول داده و فیلتر خالص اتصال‌ها/MCP**
   - `lib/tools/connections.ts` (جدید): انواع `McpCategoryId`/`McpConnector`؛ ثابت‌های `MCP_CATEGORIES` (۶ دسته: همه، بهره‌وری و تیم، توسعه و زیرساخت، فروش و پرداخت، داده و تحلیل، محتوا و رسانه) و `MCP_CONNECTORS` (۳۷ مورد با `id`، نام فارسی مطابق فهرست، `nameEn`، توضیح فارسی، دسته، `previewManaged` فقط برای ElevenLabs/Miro/Gmail و `popular` برای ۹ پیشنهاد محبوب).
   - توابع خالص `getPreviewManagedConnectors` (۳ کارت نمونه)، `getMcpDirectory` (۳۴ مورد بدون کارت‌های نمونه)، `filterMcpConnectors` (فیلتر دسته + جستجوی نرمال‌شده در نام فارسی/انگلیسی/توضیح/برچسب دسته/«به‌زودی»)، `countMcpByCategory` و `mcpCategoryLabel`.
   - هیچ فیلد یا تابع اتصال واقعی (توکن/OAuth/وضعیت connected) در داده وجود ندارد؛ `previewManaged` صرفاً انتخاب کارت‌های نوار نمونه رابط است.
2. **نمای «اتصال‌ها و MCP» در فضای کاری ابزارها**
   - `components/tools/ToolsPage.tsx`: گسترش `ToolsView` به `"tools" | "chat" | "connections"`؛ افزودن آیتم «اتصال‌ها و MCP» با شمارنده ۳۷ به سایدبار (گروه جدید «اتصال‌ها») و به منوی «بیشتر»؛ به‌روزرسانی متن صداقت سایدبار و نوار «درباره این پیش‌نمایش».
   - نمای اتصال‌ها: هدر «کتابخانه اتصال‌ها / اتصال‌ها و MCP» با نشان «پیش‌نمایش — بدون اتصال واقعی»، بنر صریح «هیچ اتصال واقعی برقرار نیست» (اشاره به نبود OAuth/کلید API/ذخیره‌سازی)، بخش «پیش‌نمایش اتصال‌های مدیریت‌شده» با ۳ کارت دارای برچسب «پیش‌نمایش»، توضیح «پیش‌نمایش رابط — اتصال واقعی برقرار نیست» و دکمه «مدیریت (به‌زودی)»؛ بخش «همه MCPها» با شمارنده «X از 34 سرور MCP»، جستجو با دکمه پاک‌کردن، چیپ‌های ۶ دسته با شمارنده، حالت خالی با «پاک کردن فیلترها» و شبکه ۲ستونه کارت‌ها (نشان حرف اول با ۶ گرادینت، نام فارسی، نام انگلیسی، توضیح، دسته، برچسب «به‌زودی»، برچسب «پیشنهاد محبوب» برای ۹ مورد و دکمه «افزودن»).
   - کلیک «مدیریت (به‌زودی)» یا «افزودن» فقط یک پیام شفاف در نوار `role="status"` نشان می‌دهد؛ هیچ درخواست شبکه‌ای، تغییر وضعیت یا ذخیره‌سازی انجام نمی‌شود.
   - `app/tools.css`: افزودن استایل‌های `.tl-connections`/`.tl-mcp-*` (گرادینت نشان‌ها، کارت‌های مدیریت‌شده ۳ستونه، شبکه ۲ستونه فهرست، چیپ‌ها، دکمه‌ها، واکنش‌گرایی ۱۱۸۰/۷۶۰ و تک‌ستونه‌شدن در موبایل) و گروه ناوبری `.tl-nav-group` با سازگاری RTL/تم تاریک.
3. **تست، بررسی UI و مستندات**
   - `tests/tools-connections.test.ts` (جدید، ۱۰ تست): صحت/صداقت داده‌های ۳۷ اتصال و ۶ دسته، شمارش‌ها، ۳ کارت نمونه و ۳۴ مورد فهرست، ۹ پیشنهاد محبوب، فیلترها/جستجو/نرمال‌سازی و عدم تغییر ورودی.
   - HTTP smoke روی build تولیدی (۳۱/۳۱) شامل بررسی HTML اولیه، باندل CSS و باندل JS کلاینت؛ بررسی UI با Chrome headless + `playwright-core` (۳۶/۳۶) در دسکتاپ ۱۳۶۶×۹۰۰ و موبایل ۳۹۰×۸۴۴ شامل جستجو/فیلتر/حالت خالی/پیام‌های صادقانه/منوی بیشتر/سوییچ بازگشت و عدم سرریز افقی.
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md`.

### نتایج تست پس از تغییر
- `npm run typecheck` PASS
- `npm run lint` PASS (بدون خطا/هشدار)
- `npm test` PASS (۱۲ فایل، ۱۶۷ تست؛ فایل جدید ۱۰ تست؛ مدت ۸۰.۵۸ ثانیه)
- `npm run build` PASS (مسیر `/tools` در خروجی build)
- HTTP smoke روی `next start` تولیدی PASS — ۳۱/۳۱
- بررسی UI مرورگری (Chrome headless، اسکریپت موقت) PASS — ۳۶/۳۶
- بدون migration جدید؛ پرداخت همچنان عمداً غیرفعال.

### مشکلات/ریسک‌های باز
- کتابخانه اتصال‌ها/MCP کاملاً نمایشی است؛ هیچ اتصال واقعی (OAuth، ذخیره امن توکن، کلاینت MCP یا فراخوانی API) وجود ندارد و دکمه‌های مدیریت/افزودن فقط پیام شفاف نشان می‌دهند.
- نمای اتصال‌ها state کلاینتی است و مسیر/URL اختصاصی یا deep-link ندارد؛ با رفرش به نمای پیش‌فرض ابزارها برمی‌گردد.
- متن‌های بخش اتصال‌ها/MCP فقط فارسی‌اند و به i18n دوزبانه متصل نشده‌اند.
- بررسی UI با اسکریپت موقت انجام شد و در مخزن/CI به‌صورت E2E ثبت نشده است؛ اجرای واقعی GitHub Actions هنوز تأیید نشده است.
- در بررسی HTTP، محتوای نمای اتصال‌ها در HTML اولیه نیست (کلاینتی است) و از طریق Playwright روی همان build تولیدی تأیید شد.

### تصمیم اجرای بعدی
ثبت E2E Playwright واقعی در مخزن/CI (شامل نمای اتصال‌ها/MCP و مسیر خرید/سفارش/مدیریت)، افزودن deep-link/URL برای نمای اتصال‌ها و i18n، یا اتصال یک adapter واقعی درگاه پرداخت با حفظ پیش‌فرض غیرفعال؛ در صورت اولویت محصول و پس از طراحی امن OAuth/توکن، فعال‌سازی واقعی یکی از اتصال‌های منتخب با UI صادقانه.

## اجرای 11 — 2026-12-28

### هدف
گسترش کتابخانه «اتصال‌ها و MCP» در `/tools` با دسته دوم فهرست مرجع الصاق‌شده (۱۱۴ سرویس جدید از Waystation تا Day AI) با حفظ صداقت کامل: هیچ اتصال/OAuth/کلید API/کلاینت MCP واقعی اضافه نشود و همه موارد پیش‌نمایش/«به‌زودی» بمانند.

### شواهد بررسی
- baseline این نوبت: commit `101897f` (اجرای ۱۰) روی `origin/main` تمیز؛ ۱۲ فایل تست و ۱۶۷ تست PASS؛ سرور توسعه روی پورت ۳۰۰۰ فعال بود.
- کد فعلی: `lib/tools/connections.ts` (۳۷ اتصال)، `components/tools/ToolsPage.tsx` (نمای connections با شمارنده‌های داینامیک از `MCP_CONNECTORS.length` و `mcpDirectory.length`)، `tests/tools-connections.test.ts` (۱۰ تست).
- محتوای الصاقی شامل ۱۱۴ سرویس یکتا (Waystation–ZoomInfo، Square–Vibe Prospecting، Port–Omi، Hugging Face–LSEG، Debugg AI–Google Slides، Cloudflare Observability–Day AI) بود. برای ۱۱ مورد جدید (Zocks، ZoomInfo، Synapse، Tango، Vibe Prospecting، Omi، Krisp، LSEG، Consensus، Craft، Day AI) توضیح خالی/ناقص بود؛ طبق تصمیم اجرای ۱۰ متن خنثی «توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.» استفاده شد. توضیح ScrapeGraphAI و Google Slides بر اساس بخش قابل‌خواندن مرجع تکمیل شد.
- بخش‌های دیگر پیام الصاقی (اسکریپت‌های بسته‌بندی مهارت و تنظیمات MCP Market Hub همراه با یک کلید API) به این مخزن/قابلیت مربوط نبودند؛ هیچ‌کدام ذخیره یا استفاده نشدند و کلید در هیچ فایلی نوشته نشد.

### تغییرات انجام‌شده
1. **داده کتابخانه اتصال‌ها**
   - `lib/tools/connections.ts`: افزودن ۱۱۴ شیء `McpConnector` جدید با `id` امن یکتا، نام فارسی/انگلیسی، توضیح فارسی و دسته؛ مجموع ۱۵۱ اتصال (۳ کارت نمونه `previewManaged` + ۱۴۸ مورد فهرست). هیچ فیلد اتصال واقعی اضافه نشد و ۹ «پیشنهاد محبوب» قبلی بدون تغییر ماندند.
   - شمارش دسته‌های فهرست: بهره‌وری ۳۱، توسعه ۳۶، فروش ۲۲، داده ۳۶، محتوا ۲۳ (جمع ۱۴۸).
   - UI نیازی به تغییر کد نداشت چون شمارنده سایدبار (`MCP_CONNECTORS.length`)، متن معرفی و شمارنده‌های دسته/فهرست همه داینامیک بودند؛ `ToolsPage.tsx` و `app/tools.css` بدون تغییر ماندند.
2. **تست‌ها**
   - `tests/tools-connections.test.ts`: گسترش تست داده به ۱۵۱ اتصال/۱۴۸ فهرست و شمارش‌های جدید؛ به‌روزرسانی انتظارهای جستجو برای داده‌های جدید (سئو، اشتراک‌ها، پرداخت‌ها، دسته commerce) و افزودن یک تست برای جستجوی سرویس‌های جدید و بررسی ۱۳ متن خنثی.
3. **مستندات**
   - به‌روزرسانی `README.md`، `docs/ARCHITECTURE.md`، `docs/DEVELOPMENT_ROADMAP.md`، `docs/TEST_REPORT.md` و همین گزارش.

### نتایج تست پس از تغییر
- `npm run typecheck` PASS
- `npm run lint` PASS (بدون خطا/هشدار)
- `npm test` PASS (۱۲ فایل، ۱۶۸ تست؛ `tools-connections` اکنون ۱۱ تست؛ مدت ۸۵.۸۰ ثانیه)
- `npm run build` PASS (مسیر `/tools` در خروجی build)
- HTTP smoke روی `next start` تولیدی PASS — ۳۵/۳۵ (شامل شمارنده ۱۵۱ و وجود نام سرویس‌های جدید در باندل کلاینت)
- بررسی UI مرورگری (Chrome headless، اسکریپت موقت، build تولیدی) PASS — ۴۶/۴۶ (دسکتاپ ۱۳۶۶×۹۰۰ و موبایل ۳۹۰×۸۴۴؛ ۱۴۸ کارت، جستجوهای فارسی/انگلیسی، چیپ‌های دسته با شمارش جدید، حالت خالی، پیام‌های صادقانه، منوی بیشتر، عدم سرریز افقی و بدون خطای صفحه)
- بدون migration جدید؛ پرداخت همچنان عمداً غیرفعال.

### مشکلات/ریسک‌های باز
- کتابخانه اتصال‌ها/MCP کاملاً نمایشی است؛ هیچ اتصال واقعی/OAuth/توکن/کلاینت MCP وجود ندارد.
- فهرست ۱۴۸ کارتی یک‌جا رندر می‌شود؛ صفحه‌بندی/بارگذاری تدریجی یا مجازی‌سازی ندارد (در بررسی مرورگری با ۱۴۸ کارت مشکلی مشاهده نشد، اما با رشد بیشتر فهرست ممکن است لازم شود).
- دسته‌بندی ۱۱۴ سرویس جدید بر اساس ماهیت سرویس انتخاب شده و ممکن است با دسته‌بندی رسمی ارائه‌دهندگان متفاوت باشد؛ ۱۱ مورد جدید بدون توضیح مرجع با متن خنثی نمایش داده می‌شوند.
- نمای اتصال‌ها state کلاینتی بدون deep-link است؛ متن‌ها فقط فارسی‌اند؛ بررسی UI با اسکریپت موقت انجام شد و E2E در مخزن/CI ثبت نشده است.
- کلید API موجود در پیام الصاقی کاربر در هیچ فایلی ذخیره نشد؛ با این حال چون در متن گفتگو قرار گرفته، توصیه می‌شود کاربر آن را در سرویس مبدأ باطل/چرخش دهد.

### تصمیم اجرای بعدی
ثبت E2E Playwright واقعی در مخزن/CI، افزودن deep-link/URL و i18n برای نمای اتصال‌ها/MCP و در صورت رشد فهرست، صفحه‌بندی/بارگذاری تدریجی؛ یا اتصال یک adapter واقعی درگاه پرداخت با حفظ پیش‌فرض غیرفعال؛ در صورت اولویت محصول و پس از طراحی امن OAuth/توکن، فعال‌سازی واقعی یکی از اتصال‌های منتخب با UI صادقانه.
