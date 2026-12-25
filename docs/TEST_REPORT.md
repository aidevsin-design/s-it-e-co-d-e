# Test Report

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