import Link from "next/link";
import {
  ArrowLeft,
  BadgeDollarSign,
  Clock3,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import type { AdminDashboardStats } from "@/lib/repositories/admin-dashboard";
import type { OrderStatus } from "@/lib/types";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  cancelled: "لغوشده",
  failed: "ناموفق",
  refunded: "بازگشت وجه",
};

const STATUS_TONES: Record<OrderStatus, string> = {
  pending_payment: "warn",
  paid: "ok",
  cancelled: "muted",
  failed: "danger",
  refunded: "info",
};

function faNum(value: number): string {
  return new Intl.NumberFormat("fa-IR").format(value);
}

function faPrice(value: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;
}

function faDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function AdminDashboard({ stats }: { stats: AdminDashboardStats }) {
  const cards = [
    {
      label: "درآمد پرداخت‌شده",
      value: faPrice(stats.orders.revenuePaid),
      hint: `${faNum(stats.orders.paidCount)} سفارش پرداخت‌شده`,
      icon: BadgeDollarSign,
      tone: "brand",
    },
    {
      label: "کل سفارش‌ها",
      value: faNum(stats.orders.total),
      hint: `${faNum(stats.orders.last30Days)} سفارش در ۳۰ روز گذشته`,
      icon: ShoppingBag,
      tone: "info",
    },
    {
      label: "محصولات",
      value: faNum(stats.products.total),
      hint: `${faNum(stats.products.published)} منتشرشده / ${faNum(stats.products.draft)} پیش‌نویس`,
      icon: Package,
      tone: "ok",
    },
    {
      label: "کاربران",
      value: faNum(stats.users.total),
      hint: "تعداد کل حساب‌های ثبت‌شده",
      icon: Users,
      tone: "warn",
    },
  ] as const;

  return (
    <main className="ad-wrap" id="admin-main">
      <div className="ad-head">
        <div>
          <p className="ad-eyebrow">نمای کلی مدیریت</p>
          <h1 className="ad-title">داشبورد مدیریت</h1>
          <p className="ad-sub">خلاصه وضعیت واقعی فروشگاه، سفارش‌ها و محصولات.</p>
        </div>
        <div className="ad-head-actions">
          <Link href="/admin/orders" className="s-btn s-btn--primary s-btn--sm">
            مدیریت سفارش‌ها
            <ArrowLeft size={16} className="s-flip-rtl" aria-hidden="true" />
          </Link>
          <Link href="/admin/products" className="s-btn s-btn--ghost s-btn--sm">
            مدیریت محصولات
          </Link>
        </div>
      </div>

      <section className="ad-stats-grid" aria-label="آمار کلیدی">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className={`ad-stat-card tone-${card.tone}`}>
              <div className="ad-stat-icon" aria-hidden="true">
                <Icon size={20} />
              </div>
              <div className="ad-stat-copy">
                <p className="ad-stat-label">{card.label}</p>
                <p className="ad-stat-value">{card.value}</p>
                <p className="ad-stat-hint">{card.hint}</p>
              </div>
            </article>
          );
        })}
      </section>

      <div className="ad-dash-grid">
        <section className="ad-panel" aria-labelledby="orders-status-title">
          <div className="ad-panel-head">
            <div>
              <h2 id="orders-status-title" className="ad-panel-title">وضعیت سفارش‌ها</h2>
              <p className="ad-panel-sub">تفکیک وضعیت سفارش‌های ثبت‌شده در سیستم.</p>
            </div>
            <span className="ad-pill">
              <Clock3 size={14} aria-hidden="true" />
              ۳۰ روز اخیر: {faNum(stats.orders.last30Days)}
            </span>
          </div>
          <div className="ad-status-list">
            {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((status) => {
              const count = stats.orders.byStatus[status] ?? 0;
              const total = Math.max(stats.orders.total, 1);
              const pct = Math.round((count / total) * 100);
              return (
                <div key={status} className="ad-status-row">
                  <div className="ad-status-meta">
                    <span className={`ad-status-badge tone-${STATUS_TONES[status]}`}>{STATUS_LABELS[status]}</span>
                    <span className="ad-status-count">{faNum(count)}</span>
                  </div>
                  <div className="ad-status-bar" aria-hidden="true">
                    <span className={`ad-status-fill tone-${STATUS_TONES[status]}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="ad-panel" aria-labelledby="products-summary-title">
          <div className="ad-panel-head">
            <div>
              <h2 id="products-summary-title" className="ad-panel-title">خلاصه محصولات</h2>
              <p className="ad-panel-sub">وضعیت انتشار محصولات فروشگاه.</p>
            </div>
          </div>
          <div className="ad-summary-list">
            <div className="ad-summary-row"><span>منتشرشده</span><strong>{faNum(stats.products.published)}</strong></div>
            <div className="ad-summary-row"><span>پیش‌نویس</span><strong>{faNum(stats.products.draft)}</strong></div>
            <div className="ad-summary-row"><span>آرشیو</span><strong>{faNum(stats.products.archived)}</strong></div>
            <div className="ad-summary-row is-total"><span>مجموع</span><strong>{faNum(stats.products.total)}</strong></div>
          </div>
          <div className="ad-panel-foot">
            <Link href="/admin/products" className="ad-inline-link">
              رفتن به مدیریت محصولات
              <ArrowLeft size={14} className="s-flip-rtl" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <section className="ad-panel" aria-labelledby="recent-orders-title">
        <div className="ad-panel-head">
          <div>
            <h2 id="recent-orders-title" className="ad-panel-title">آخرین سفارش‌ها</h2>
            <p className="ad-panel-sub">جدیدترین سفارش‌های ثبت‌شده.</p>
          </div>
          <Link href="/admin/orders" className="ad-inline-link">
            مشاهده همه
            <ArrowLeft size={14} className="s-flip-rtl" aria-hidden="true" />
          </Link>
        </div>

        {stats.recentOrders.length === 0 ? (
          <p className="ad-empty">هنوز سفارشی ثبت نشده است.</p>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>شماره سفارش</th>
                  <th>مشتری</th>
                  <th>وضعیت</th>
                  <th>مبلغ</th>
                  <th>تاریخ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="ad-mono">{order.orderNumber}</td>
                    <td>{order.customerName}</td>
                    <td>
                      <span className={`ad-status-badge tone-${STATUS_TONES[order.status]}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td>{faPrice(order.total)}</td>
                    <td className="ad-date">{faDate(order.createdAt)}</td>
                    <td>
                      <Link href={`/orders/${order.id}/invoice`} className="ad-inline-link">
                        جزئیات
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
