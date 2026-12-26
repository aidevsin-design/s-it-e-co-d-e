# Architecture (واقعی پروژه)

## وضعیت فعلی
- نوع پروژه: Next.js 16 (App Router) + React 19 + TypeScript.
- نام بسته: `kodra-header-platform` (هدر پیشرفته + زیرساخت فروشگاه دیجیتال).
- الگو: Monolith ماژولار در یک مخزن Next.js.
- داده: لایه `lib/db` با دو درایور (`pg` برای PostgreSQL واقعی، `@electric-sql/pglite` برای توسعه/تست محلی). Migration نسخه‌دار در `lib/db/migrations.ts`.

## ماژول‌های موجود (کد واقعی)
- **Auth/Session/RBAC**: `app/api/auth/*`, `lib/auth/*` (scrypt hash، نشست HttpOnly با هش SHA-256 در DB، guard ادمین).
- **Header config**: `app/api/header-config/route.ts`, `lib/header-store.ts`, `lib/normalize.ts` (ذخیره JSON فایل + بکاپ اتمیک، محافظت ادمین، کنترل تعارض updatedAt).
- **Catalog/Products**: `app/products/*`, `app/categories/*`, `app/api/products/*`, `lib/repositories/catalog.ts`, `lib/validation/product.ts`.
- **Admin products**: `app/admin/products/*`, `app/api/admin/products/*`.
- **Orders (tracking + admin)**: `app/api/orders/*`, `app/api/admin/orders/*`, `app/orders/*`, `app/admin/orders/*`, `lib/repositories/orders.ts`, `lib/validation/order.ts` (ثبت idempotent سفارش در انتظار پرداخت با شماره پیگیری `KD-XXXXXX`، تاریخچه/جزئیات سفارش کاربر، فهرست/فیلتر/جستجوی سفارش‌ها برای ادمین با اطلاعات مشتری و لغو سفارش در انتظار پرداخت).
- **Payments (foundation، پیش‌فرض غیرفعال)**: `lib/payments/provider.ts` (قرارداد `PaymentProvider`، registry و provider غیرفعال `disabled`؛ `PAYMENT_PROVIDER` ناشناخته هم به disabled برمی‌گردد)، `lib/payments/service.ts` (شروع پرداخت، وضعیت پرداخت، اعتبارسنجی/پردازش webhook و Audit Log)، `lib/repositories/payments.ts` (تراکنش‌ها و رویدادهای idempotent)، `app/api/orders/[id]/payment/route.ts`, `app/api/payments/webhook/[provider]/route.ts`.
- **Deliverables**: `lib/repositories/deliverables.ts` (ساخت idempotent پس از paid، لیست، attach/revoke/delivered)، `lib/deliverables/signed-url.ts` (HMAC-SHA256 + انقضا)، `lib/deliverables/storage.ts` (resolve امن داخل `DELIVERABLES_ROOT`، پاک‌سازی نام فایل، ذخیره/حذف فایل آپلود در `uploads/<deliverableId>/<token>/`، سقف ۲۵MB)، `lib/deliverables/service.ts` (مالکیت/وضعیت سفارش، دانلود امن با جلوگیری از traversal، آپلود ادمین با بررسی نوع/وضعیت و جایگزینی امن)، `app/api/orders/[id]/deliverables/route.ts`، `app/api/deliverables/[id]/download/route.ts`، `app/api/admin/deliverables/[id]/route.ts`، `app/api/admin/deliverables/[id]/upload/route.ts`، `components/orders/OrderDetail.tsx`، `components/admin/AdminDeliverablesPanel.tsx`.
- **Order invoice/receipt**: `lib/orders/invoice.ts` (`formatInvoiceNumber`، `buildOrderInvoice`، `getOrderInvoiceForActor`؛ تفکیک صادقانه پیش‌فاکتور/رسید و فقط اطلاعات مجاز تراکنش `paid`), `app/orders/[id]/invoice/page.tsx` (force-dynamic، `noindex,nofollow`، فقط مالک/مدیر), `components/orders/OrderInvoiceView.tsx` (نمای چاپی با `window.print()` و `.s-no-print`), لینک از `components/orders/OrderDetail.tsx` و `components/admin/AdminOrdersManager.tsx`، کلیدهای `orders.invoice.*` در `lib/i18n.ts` و استایل `.s-invoice-*`/`@media print` در `app/catalog.css`؛ بدون migration جدید. `lib/repositories/orders.ts` شامل `getOrderCustomer` و `lib/repositories/payments.ts` شامل `getPaidPaymentIntentForOrder` شد.
- **Audit log**: `lib/repositories/audit.ts`, جدول `audit_logs`.
- **UI**: `components/*` (header, catalog, admin, auth, orders, providers, storefront).

## جدول‌های DB
- Migration `0001_phase0_phase1_core`: `users`, `sessions`, `seller_profiles`, `categories`, `products`, `audit_logs`.
- Migration `0002_orders_foundation`: `orders`, `order_items` (+ ایندکس‌های user/status/date/order).
- Migration `0003_orders_tracking`: `orders.order_number` (sequence از ۱۰۰۱ + ایندکس یکتا + backfill سفارش‌های قبلی) و `orders.idempotency_key` (یکتا به ازای `user_id` برای کلیدهای غیرتهی).
- Migration `0004_payments_foundation`: `payment_intents` (وضعیت `pending/paid/failed/cancelled`، یکتایی `(provider, provider_reference)` و ایندکس یکتای جزئی «یک pending برای هر سفارش») و `payment_events` (یکتایی `(provider, event_id)` برای idempotency webhook + ایندکس‌های intent/order).
- Migration `0005_deliverables_foundation`: `deliverables` (type `file`/`license`/`service`، status `pending`/`available`/`delivered`/`revoked`، مسیر فایل/کلید/توضیح، یکتایی `(order_id, product_id, type)`، ایندکس order/status).

## امنیت پیاده‌شده (تأییدشده در کد/تست)
- هش رمز scrypt + salt تصادفی + `timingSafeEqual`.
- نشست تصادفی 32 بایت، ذخیره فقط hash در DB، کوکی `HttpOnly`/`SameSite=Lax`/`Secure` (در HTTPS)، TTL 24h/30d.
- RBAC سمت سرور برای `/admin*` و APIهای ادمین.
- اعتبارسنجی Zod برای ورودی‌های auth/product.
- محدودیت اندازه بدنه JSON (stream + سقف بایت واقعی).
- بررسی Origin برای درخواست‌های تغییردهنده + JSON content-type (و multipart/form-data برای آپلود تحویل).
- Rate limit ورود ناموفق (10 تلاش/15 دقیقه بر اساس identifier در audit log).
- Rate limit ثبت‌نام بر اساس IP (10 ثبت‌نام موفق/60 دقیقه) + ثبت رویداد `auth.register_blocked`.
- Audit log برای auth/header/product/order/payment/delivery (`order.create`, `order.cancel`, `payment.intent_created`, `payment.paid`, `payment.failed`, `payment.cancelled`, `deliverable.attach`, `deliverable.upload`, `deliverable.revoke`, `deliverable.download`).
- ثبت سفارش idempotent با کلید یکتای هر کاربر (`orders_user_idempotency_uq`)؛ تکرار همان کلید همان سفارش را برمی‌گرداند و Audit/سفارش تکراری نمی‌سازد.
- گذار وضعیت سفارش در این مرحله فقط `pending_payment → cancelled` توسط مدیر است؛ لغو دوباره `409` می‌دهد و مالکیت سفارش در صفحات `/orders*` و API کاربران بررسی می‌شود. لغو مدیر تراکنش‌های `pending` همان سفارش را هم لغو می‌کند.
- **پرداخت عمداً غیرفعال**: فقط provider `disabled` در registry ثبت شده است؛ `POST /api/orders/[id]/payment` با کد `PAYMENT_DISABLED` و وضعیت `503` پاسخ می‌دهد و webhook درگاه غیرفعال `503`/ناشناخته `404` است؛ هیچ مسیر عمومی سفارشی را `paid` نمی‌کند.
- **آمادگی امن webhook**: مسیر webhook بدنه خام UTF-8 را با سقف ۶۴KB می‌خواند (`readRawBody`)؛ adapter فعال باید امضا را روی همان بدنه بررسی کند. رویدادها با `(provider, event_id)` یکتا هستند، مبلغ/ارز باید با تراکنش هم‌خوان باشد، `payment.paid` فقط از تراکنش `pending` و سفارش `pending_payment` پذیرفته می‌شود و قفل‌ها به ترتیب «سفارش سپس تراکنش» گرفته می‌شوند. خطاهای adapter (پاسخ نامعتبر/آدرس ناامن) هیچ تراکنشی ثبت نمی‌کنند.
- **تحویل امن**: deliverableها پس از `payment.paid` (و lazy self-heal در خواندن سفارش paid) به‌صورت idempotent ساخته می‌شوند؛ محتوا توسط ادمین از پنل `/admin/orders` یا API ادمین ثبت می‌شود. لینک دانلود فایل با HMAC-SHA256 و TTL امضا می‌شود (`DOWNLOAD_SIGNING_SECRET` در production اجباری)، مسیر فایل در `DELIVERABLES_ROOT` resolve و traversal مسدود می‌شود، دانلود فقط برای سفارش `paid` و deliverable فعال مجاز است، و revoke/expiry/invalid token خطای صریح می‌دهد. مسیر فایل خام و کلید لایسنس به کاربر غیرمالک/در حالت نامناسب افشا نمی‌شود.
- **آپلود فایل تحویل (ادمین)**: `POST /api/admin/deliverables/[id]/upload` فقط با `requireAdmin`، بررسی Origin، `Content-Type: multipart/form-data` و سقف واقعی بایت‌ها (۲۵MB فایل + سربار فرم) بدنه را استریم می‌خواند؛ فقط مورد نوع `file` در وضعیت `pending`/`available` پذیرفته می‌شود (لغوشده/تحویل‌شده `409`). نام فایل پاک‌سازی می‌شود (حذف مسیر/کاراکتر کنترلی/نام‌های رزرو ویندوز، حفظ نام فارسی)، ذخیره‌سازی در `DELIVERABLES_ROOT/uploads/<deliverableId>/<token>/<safeName>` با پوشه تصادفی و `flag: wx` انجام می‌شود، مسیر نسبی با `/` ذخیره می‌شود و هنگام جایگزینی فقط فایل آپلود قبلی (داخل `uploads`) حذف می‌شود؛ Audit `deliverable.upload` با حجم/نام امن ثبت می‌شود.
- **صورتحساب/رسید سفارش**: صفحه `/orders/[id]/invoice` فقط برای مالک سفارش یا مدیر رندر می‌شود (مهمان → هدایت به ورود با پارامتر `next`، غیرمالک/ناموجود → ۴۰۴)، `force-dynamic` با `Cache-Control` شامل `no-store` و متادیتای `noindex, nofollow`. اطلاعات پرداخت فقط برای سفارش `paid` و از تراکنش `paid` همان سفارش (`getPaidPaymentIntentForOrder`) خوانده می‌شود و صرفاً `provider`/`providerReference`/`amount`/`currency`/`paidAt` وارد سند می‌شود؛ `redirectUrl`، `failureReason`، شناسه کاربر و تراکنش‌های ناموفق (حتی اگر جدیدتر باشند) افشا نمی‌شوند. سند صریحاً «صورتحساب داخلی فروشگاه، نه فاکتور مالیاتی رسمی» معرفی می‌شود و سفارش‌های غیر `paid` فقط پیش‌فاکتور بدون اطلاعات پرداخت می‌گیرند.
- حذف لینک‌های ناامن در normalize هدر (`javascript:`, `data:`, ...).
- هدرهای امنیتی پایه در `next.config.ts` (nosniff, frame deny, referrer-policy, permissions-policy, HSTS).

## شکاف‌های معماری/عملیاتی (واقعی)
- سفارش‌ها ثبت می‌شوند و قابل پیگیری‌اند (شماره خوانا، idempotency، تاریخچه مشتری، مدیریت/لغو ادمین) و پایه adapter پرداخت + مدل `payment_intents`/`payment_events` + سرویس webhook امن آماده است؛ همچنین تحویل امن (deliverables، لینک دانلود موقت امضاشده، پنل ادمین برای آپلود فایل/ثبت کلید و توضیح/لغو تحویل، نمایش در صفحه سفارش) فعال است. اما **درگاه واقعی متصل نیست** (فقط `disabled` ثبت شده)، رویداد refund، UI پرداخت، اتصال خودکار منبع واقعی فایل/لایسنس، اعلان‌ها و فاکتور مالیاتی رسمی/PDF سمت سرور هنوز پیاده نشده (ادامه فاز 2)؛ در این میان پیش‌فاکتور/رسید داخلی قابل چاپ سفارش اضافه شده است.
- بدون سبد خرید پایدار سمت سرور/DB (state کلاینت + localStorage؛ سفارش از payload کلاینت با اعتبارسنجی و قیمت‌گذاری سمت سرور ساخته می‌شود).
- بدون پنل فروشنده/کمیسیون/تسویه (فاز 3).
- بدون middleware مرکزی؛ حفاظت مسیرها در layout/route handler انجام می‌شود.
- بدون تست E2E مرورگر؛ تست‌ها Vitest + route handler/API-level هستند. گردش کار CI (`.github/workflows/ci.yml`) برای typecheck/lint/test/build اضافه شده اما اجرای واقعی آن روی GitHub Actions هنوز مشاهده/تأیید نشده است.
- بدون سیستم بکاپ/بازیابی DB خودکار (فقط بکاپ فایل header-config).
- `.data/pglite` محلی وجود دارد (نباید حذف/دستکاری شود).
- هیچ secret واقعی در repo دیده نشد؛ `.env.example` موجود است.