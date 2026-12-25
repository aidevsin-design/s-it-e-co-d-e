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
- **Orders (foundation)**: `app/api/orders/*`, `lib/repositories/orders.ts`, `lib/validation/order.ts` (ثبت سفارش در انتظار پرداخت، لیست/جزئیات سفارش کاربر؛ ادمین می‌تواند جزئیات هر سفارش را ببیند).
- **Audit log**: `lib/repositories/audit.ts`, جدول `audit_logs`.
- **UI**: `components/*` (header, catalog, admin, auth, providers, storefront).

## جدول‌های DB
- Migration `0001_phase0_phase1_core`: `users`, `sessions`, `seller_profiles`, `categories`, `products`, `audit_logs`.
- Migration `0002_orders_foundation`: `orders`, `order_items` (+ ایندکس‌های user/status/date/order).

## امنیت پیاده‌شده (تأییدشده در کد/تست)
- هش رمز scrypt + salt تصادفی + `timingSafeEqual`.
- نشست تصادفی 32 بایت، ذخیره فقط hash در DB، کوکی `HttpOnly`/`SameSite=Lax`/`Secure` (در HTTPS)، TTL 24h/30d.
- RBAC سمت سرور برای `/admin*` و APIهای ادمین.
- اعتبارسنجی Zod برای ورودی‌های auth/product.
- محدودیت اندازه بدنه JSON (stream + سقف بایت واقعی).
- بررسی Origin برای درخواست‌های تغییردهنده + JSON content-type.
- Rate limit ورود ناموفق (10 تلاش/15 دقیقه بر اساس identifier در audit log).
- Rate limit ثبت‌نام بر اساس IP (10 ثبت‌نام موفق/60 دقیقه) + ثبت رویداد `auth.register_blocked`.
- Audit log برای auth/header/product.
- حذف لینک‌های ناامن در normalize هدر (`javascript:`, `data:`, ...).
- هدرهای امنیتی پایه در `next.config.ts` (nosniff, frame deny, referrer-policy, permissions-policy, HSTS).

## شکاف‌های معماری/عملیاتی (واقعی)
- پایه سفارش وجود دارد (ثبت سفارش `pending_payment` + لیست/جزئیات)؛ اما Payment/Download/License/تحویل امن هنوز پیاده نشده (ادامه فاز 2).
- بدون سبد خرید پایدار سمت سرور/DB (فقط state کلاینت؛ سفارش از payload کلاینت با اعتبارسنجی سمت سرور ساخته می‌شود).
- بدون پنل فروشنده/کمیسیون/تسویه (فاز 3).
- بدون middleware مرکزی؛ حفاظت مسیرها در layout/route handler انجام می‌شود.
- بدون تست E2E مرورگر در CI؛ تست‌ها Vitest + route handler/API-level هستند.
- بدون سیستم بکاپ/بازیابی DB خودکار (فقط بکاپ فایل header-config).
- `.data/pglite` محلی وجود دارد (نباید حذف/دستکاری شود).
- هیچ secret واقعی در repo دیده نشد؛ `.env.example` موجود است.