"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ClipboardList, ExternalLink, LayoutDashboard, LogOut, Package, PanelsTopLeft, Store } from "lucide-react";
import type { User } from "@/lib/types";
import { cn, pick } from "@/lib/utils";

export function AdminTopBar({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const isProducts = pathname?.startsWith("/admin/products") ?? false;
  const isOrders = pathname?.startsWith("/admin/orders") ?? false;
  const isHeader = pathname?.startsWith("/admin/header") ?? false;
  const isSellers = pathname?.startsWith("/admin/sellers") ?? false;
  const isDashboard = !isProducts && !isOrders && !isHeader && !isSellers;

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      /* حتی اگر پاسخ نرسید، کاربر را به صفحه ورود ببر */
    } finally {
      setLoggingOut(false);
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <header className="a-admin-bar">
      <div className="a-admin-bar-side">
        <Link href="/admin" className="a-admin-brand">
          <span className="a-admin-brand-mark" aria-hidden="true">
            <LayoutDashboard size={18} />
          </span>
          <span>
            <strong>پنل مدیریت کُدرا</strong>
            <small>{user.roles.includes("admin") ? "دسترسی مدیر" : "دسترسی محدود"}</small>
          </span>
        </Link>
      </div>

      <nav className="a-admin-nav" aria-label="ناوبری پنل مدیریت">
        <Link href="/admin" className={cn("a-admin-nav-link", isDashboard && "is-active")}>
          <LayoutDashboard size={16} aria-hidden="true" />
          داشبورد
        </Link>
        <Link href="/admin/products" className={cn("a-admin-nav-link", isProducts && "is-active")}>
          <Package size={16} aria-hidden="true" />
          محصولات
        </Link>
        <Link href="/admin/orders" className={cn("a-admin-nav-link", isOrders && "is-active")}>
          <ClipboardList size={16} aria-hidden="true" />
          سفارش‌ها
        </Link>
        <Link href="/admin/sellers" className={cn("a-admin-nav-link", isSellers && "is-active")}>
          <Store size={16} aria-hidden="true" />
          فروشندگان
        </Link>
        <Link href="/admin/header" className={cn("a-admin-nav-link", isHeader && "is-active")}>
          <PanelsTopLeft size={16} aria-hidden="true" />
          هدر سایت
        </Link>
      </nav>

      <div className="a-admin-user">
        <span className="a-admin-avatar" aria-hidden="true">
          {pick(user.initials, "fa")}
        </span>
        <span className="a-admin-user-copy">
          <strong>{pick(user.name, "fa")}</strong>
          <small dir="ltr">{user.email || user.phone}</small>
        </span>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="a-admin-icon-link"
          aria-label="مشاهده فروشگاه"
          title="مشاهده فروشگاه"
        >
          <ExternalLink size={17} />
        </a>
        <button
          type="button"
          className="a-admin-logout"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut size={16} aria-hidden="true" />
          {loggingOut ? "در حال خروج..." : "خروج"}
        </button>
      </div>
    </header>
  );
}
