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
- **Audit log**: `lib/repositories/audit.ts`, جدول `audit_logs`.
- **UI**: `components/*` (header, catalog, admin, auth, orders, providers, storefront).

## جدول‌های DB
- Migration `0001_phase0_phase1_core`: `users`, `sessions`, `seller_profiles`, `categories`, `products`, `audit_logs`.
- Migration `0002_orders_foundation`: `orders`, `order_items` (+ ایندکس‌های user/status/date/order).
- Migration `0003_orders_tracking`: `orders.order_number` (sequence از ۱۰۰۱ + ایندکس یکتا + backfill سفارش‌های قبلی) و `orders.idempotency_key` (یکتا به ازای `user_id` برای کلیدهای غیرتهی).

## امنیت پیاده‌شده (تأییدشده در کد/تست)
- هش رمز scrypt + salt تصادفی + `timingSafeEqual`.
- نشست تصادفی 32 بایت، ذخیره فقط hash در DB، کوکی `HttpOnly`/`SameSite=Lax`/`Secure` (در HTTPS)، TTL 24h/30d.
- RBAC سمت سرور برای `/admin*` و APIهای ادمین.
- اعتبارسنجی Zod برای ورودی‌های auth/product.
- محدودیت اندازه بدنه JSON (stream + سقف بایت واقعی).
- بررسی Origin برای درخواست‌های تغییردهنده + JSON content-type.
- Rate limit ورود ناموفق (10 تلاش/15 دقیقه بر اساس identifier در audit log).
- Rate limit ثبت‌نام بر اساس IP (10 ثبت‌نام موفق/60 دقیقه) + ثبت رویداد `auth.register_blocked`.
- Audit log برای auth/header/product/order (`order.create`, `order.cancel`).
- ثبت سفارش idempotent با کلید یکتای هر کاربر (`orders_user_idempotency_uq`)؛ تکرار همان کلید همان سفارش را برمی‌گرداند و Audit/سفارش تکراری نمی‌سازد.
- گذار وضعیت سفارش در این مرحله فقط `pending_payment → cancelled` توسط مدیر است؛ لغو دوباره `409` می‌دهد و مالکیت سفارش در صفحات `/orders*` و API کاربران بررسی می‌شود.
- حذف لینک‌های ناامن در normalize هدر (`javascript:`, `data:`, ...).
- هدرهای امنیتی پایه در `next.config.ts` (nosniff, frame deny, referrer-policy, permissions-policy, HSTS).

## شکاف‌های معماری/عملیاتی (واقعی)
- سفارش‌ها ثبت می‌شوند و قابل پیگیری‌اند (شماره خوانا، idempotency، تاریخچه مشتری، مدیریت/لغو ادمین)؛ اما Payment/Webhook/Refund/Download/License/تحویل امن و فاکتور رسمی هنوز پیاده نشده (ادامه فاز 2).
- بدون سبد خرید پایدار سمت سرور/DB (state کلاینت + localStorage؛ سفارش از payload کلاینت با اعتبارسنجی و قیمت‌گذاری سمت سرور ساخته می‌شود).
- بدون پنل فروشنده/کمیسیون/تسویه (فاز 3).
- بدون middleware مرکزی؛ حفاظت مسیرها در layout/route handler انجام می‌شود.
- بدون تست E2E مرورگر در CI؛ تست‌ها Vitest + route handler/API-level هستند.
- بدون سیستم بکاپ/بازیابی DB خودکار (فقط بکاپ فایل header-config).
- `.data/pglite` محلی وجود دارد (نباید حذف/دستکاری شود).
- هیچ secret واقعی در repo دیده نشد؛ `.env.example` موجود است.