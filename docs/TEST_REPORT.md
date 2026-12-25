# Test Report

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
- پرداخت واقعی/درگاه وجود ندارد؛ سناریوهای `paid`/`failed`/`refunded` عمداً پیاده‌سازی نشده‌اند.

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