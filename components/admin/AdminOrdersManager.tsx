"use client";

import { Fragment, useMemo, useState } from "react";
import { Ban, Eye, EyeOff, ReceiptText, RefreshCw, Search } from "lucide-react";
import type { AdminOrder, Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AdminDeliverablesPanel } from "./AdminDeliverablesPanel";

const ORDER_STATUSES: OrderStatus[] = ["pending_payment", "paid", "cancelled", "failed", "refunded"];

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "در انتظار پرداخت",
  paid: "پرداخت‌شده",
  cancelled: "لغوشده",
  failed: "ناموفق",
  refunded: "بازپرداخت‌شده",
};

const STATUS_TONES: Record<OrderStatus, string> = {
  pending_payment: "is-pending",
  paid: "is-paid",
  cancelled: "is-cancelled",
  failed: "is-failed",
  refunded: "is-refunded",
};

const DELIVERY_LABELS: Record<string, string> = {
  file: "فایل",
  license: "لایسنس",
  service: "سرویس فعال",
};

type Notice = { kind: "ok" | "err"; text: string };
type StatusFilter = "all" | OrderStatus;

type OrdersListResponse = { ok?: boolean; error?: string; orders?: AdminOrder[] };
type OrderActionResponse = { ok?: boolean; error?: string; order?: Order };

function formatToman(value: number): string {
  return `${value.toLocaleString("fa-IR")} تومان`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(date);
  } catch {
    return iso;
  }
}

export function AdminOrdersManager({ initialOrders }: { initialOrders: AdminOrder[] }) {
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      all: orders.length,
      pending_payment: 0,
      paid: 0,
      cancelled: 0,
      failed: 0,
      refunded: 0,
    };
    for (const order of orders) result[order.status] += 1;
    return result;
  }, [orders]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        order.orderNumber,
        order.id,
        order.customer.name.fa,
        order.customer.name.en,
        order.customer.email,
        order.customer.phone,
        ...order.items.flatMap((item) => [item.productName.fa, item.productName.en]),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [orders, search, statusFilter]);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/orders?limit=200", { credentials: "same-origin" });
      const data = (await response.json().catch(() => null)) as OrdersListResponse | null;
      if (!response.ok || !data?.ok || !Array.isArray(data.orders)) {
        setNotice({ kind: "err", text: data?.error || "به‌روزرسانی فهرست سفارش‌ها ناموفق بود." });
        return;
      }
      setOrders(data.orders);
      setNotice({ kind: "ok", text: "فهرست سفارش‌ها به‌روزرسانی شد." });
    } catch {
      setNotice({ kind: "err", text: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCancel(order: AdminOrder) {
    if (busyId) return;
    const confirmed = window.confirm(
      `سفارش ${order.orderNumber} لغو شود؟ سفارش برای مشتری باقی می‌ماند اما دیگر قابل پرداخت نیست.`,
    );
    if (!confirmed) return;
    setBusyId(order.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      const data = (await response.json().catch(() => null)) as OrderActionResponse | null;
      if (!response.ok || !data?.ok || !data.order) {
        setNotice({ kind: "err", text: data?.error || "لغو سفارش ناموفق بود." });
        return;
      }
      const saved = data.order;
      setOrders((prev) =>
        prev.map((item) => (item.id === saved.id ? { ...item, ...saved, customer: item.customer } : item)),
      );
      setNotice({ kind: "ok", text: `سفارش ${order.orderNumber} لغو شد.` });
    } catch {
      setNotice({ kind: "err", text: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="a-shell a-products-shell">
      <div className="a-main ap-main">
        <header className="a-top">
          <div>
            <p className="a-eyebrow">مدیریت فروشگاه</p>
            <h1 className="a-title">سفارش‌ها</h1>
            <p className="a-sub">
              سفارش‌های ثبت‌شده را با اطلاعات مشتری، اقلام و وضعیت پرداخت بررسی کنید. درگاه پرداخت هنوز فعال نیست؛
              سفارش‌های «در انتظار پرداخت» را می‌توانید در صورت نیاز لغو کنید. در جزئیات هر سفارش، بخش «تحویل و دانلود»
              برای آپلود فایل، ثبت کلید لایسنس/توضیح سرویس و لغو تحویل سفارش‌های پرداخت‌شده در دسترس است.
            </p>
          </div>
          <div className="a-top-actions">
            <button type="button" className="a-btn a-btn--ghost" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw size={16} aria-hidden="true" />
              {refreshing ? "در حال به‌روزرسانی..." : "به‌روزرسانی فهرست"}
            </button>
          </div>
        </header>

        {notice && (
          <div className={cn("a-status", notice.kind === "err" ? "is-err" : "is-ok")} role="status">
            {notice.text}
          </div>
        )}

        <section className="a-card">
          <div className="ap-toolbar">
            <div className="ap-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="جستجو با شماره سفارش، نام مشتری، ایمیل یا محصول…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="جستجوی سفارش‌ها"
              />
            </div>
            <div className="ap-status-tabs" role="tablist" aria-label="فیلتر وضعیت سفارش">
              {(["all", ...ORDER_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  className={cn("ap-status-tab", statusFilter === status && "is-active")}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "all" ? "همه" : STATUS_LABELS[status]}
                  <span>{(counts[status] ?? 0).toLocaleString("fa-IR")}</span>
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="ap-empty">
              <p>{orders.length === 0 ? "هنوز سفارشی ثبت نشده است." : "سفارشی با این فیلترها پیدا نشد."}</p>
            </div>
          ) : (
            <div className="ap-table-wrap">
              <table className="ap-table ao-table">
                <thead>
                  <tr>
                    <th>شماره سفارش</th>
                    <th>مشتری</th>
                    <th>اقلام</th>
                    <th>مبلغ کل</th>
                    <th>وضعیت</th>
                    <th>تاریخ ثبت</th>
                    <th aria-label="عملیات" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const isExpanded = expandedId === order.id;
                    const detailedId = `ao-detail-${order.id}`;
                    const firstItem = order.items[0];
                    return (
                      <Fragment key={order.id}>
                        <tr>
                          <td>
                            <strong className="ao-order-number" dir="ltr">
                              {order.orderNumber}
                            </strong>
                            <small className="ao-order-id" dir="ltr">
                              {order.id}
                            </small>
                          </td>
                          <td>
                            <div className="ap-product-copy">
                              <strong>{order.customer.name.fa}</strong>
                              <small dir="ltr">{order.customer.email}</small>
                              {order.customer.phone && <small dir="ltr">{order.customer.phone}</small>}
                            </div>
                          </td>
                          <td>
                            <div className="ap-product-copy">
                              <strong>{order.items.length.toLocaleString("fa-IR")} قلم</strong>
                              {firstItem && <small>{firstItem.productName.fa}</small>}
                            </div>
                          </td>
                          <td>
                            <span className="ap-price">{formatToman(order.total)}</span>
                          </td>
                          <td>
                            <span className={cn("ao-status-chip", STATUS_TONES[order.status])}>
                              {STATUS_LABELS[order.status]}
                            </span>
                          </td>
                          <td>
                            <time className="ao-date" dateTime={order.createdAt}>
                              {formatDate(order.createdAt)}
                            </time>
                          </td>
                          <td>
                            <div className="ap-row-actions">
                              <button
                                type="button"
                                className="a-btn a-btn--ghost ap-row-btn"
                                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                                aria-expanded={isExpanded}
                                aria-controls={detailedId}
                              >
                                {isExpanded ? (
                                  <EyeOff size={14} aria-hidden="true" />
                                ) : (
                                  <Eye size={14} aria-hidden="true" />
                                )}
                                {isExpanded ? "بستن" : "جزئیات"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr id={detailedId} className="ao-detail-row">
                            <td colSpan={7}>
                              <div className="ao-detail">
                                <div className="ao-detail-main">
                                  <h3>اقلام سفارش</h3>
                                  <ul className="ao-items">
                                    {order.items.map((item) => (
                                      <li key={item.id} className="ao-item">
                                        <div className="ao-item-copy">
                                          <strong>{item.productName.fa}</strong>
                                          <small>
                                            {item.quantity.toLocaleString("fa-IR")} × {formatToman(item.unitPrice)}
                                            {item.delivery.length > 0 &&
                                              ` · تحویل: ${item.delivery
                                                .map((kind) => DELIVERY_LABELS[kind] ?? kind)
                                                .join("، ")}`}
                                          </small>
                                        </div>
                                        <span className="ao-item-total">{formatToman(item.lineTotal)}</span>
                                      </li>
                                    ))}
                                  </ul>
                                  {order.notes && (
                                    <div className="ao-notes">
                                      <span>یادداشت مشتری</span>
                                      <p>{order.notes}</p>
                                    </div>
                                  )}
                                </div>

                                <aside className="ao-detail-side">
                                  <dl className="ao-summary">
                                    <div>
                                      <dt>جمع اقلام</dt>
                                      <dd>{formatToman(order.subtotal)}</dd>
                                    </div>
                                    {order.discountTotal > 0 && (
                                      <div>
                                        <dt>تخفیف</dt>
                                        <dd>− {formatToman(order.discountTotal)}</dd>
                                      </div>
                                    )}
                                    <div className="is-total">
                                      <dt>مبلغ کل</dt>
                                      <dd>{formatToman(order.total)}</dd>
                                    </div>
                                  </dl>

                                  <div className="ao-customer">
                                    <span className="ao-side-title">اطلاعات مشتری</span>
                                    <strong>{order.customer.name.fa}</strong>
                                    <a href={`mailto:${order.customer.email}`} dir="ltr">
                                      {order.customer.email}
                                    </a>
                                    {order.customer.phone && (
                                      <a href={`tel:${order.customer.phone}`} dir="ltr">
                                        {order.customer.phone}
                                      </a>
                                    )}
                                    <small dir="ltr">شناسه کاربر: {order.customer.id}</small>
                                  </div>

                                  <a
                                    className="ao-invoice-link"
                                    href={`/orders/${encodeURIComponent(order.id)}/invoice`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <ReceiptText size={14} aria-hidden="true" />
                                    مشاهده صورتحساب (رسید / پیش‌فاکتور)
                                  </a>

                                  {order.status === "pending_payment" && (
                                    <div className="ao-actions">
                                      <p>
                                        پرداخت آنلاین هنوز فعال نیست؛ این سفارش در انتظار پرداخت است. در صورت نیاز
                                        می‌توانید آن را لغو کنید.
                                      </p>
                                      <button
                                        type="button"
                                        className="a-btn a-btn--ghost ap-row-btn ao-cancel-btn"
                                        onClick={() => handleCancel(order)}
                                        disabled={busyId === order.id}
                                      >
                                        <Ban size={15} aria-hidden="true" />
                                        {busyId === order.id ? "در حال لغو..." : "لغو سفارش"}
                                      </button>
                                    </div>
                                  )}
                                </aside>
                              </div>
                              <AdminDeliverablesPanel orderId={order.id} orderStatus={order.status} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
