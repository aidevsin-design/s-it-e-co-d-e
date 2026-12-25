"use client";

import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { cn, formatNumber, pick } from "@/lib/utils";
import type { Order } from "@/lib/types";
import { formatOrderDate, orderStatusKey } from "./order-utils";

export function OrdersList({ orders }: { orders: Order[] }) {
  const { lang, t, formatPrice } = useStore();

  return (
    <main className="s-orders-page">
      <div className="s-container">
        <nav className="s-breadcrumb" aria-label={t("orders.breadcrumb")}>
          <Link href="/">{t("orders.home")}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t("orders.title")}</span>
        </nav>

        <header className="s-catalog-head">
          <div>
            <span className="s-eyebrow">{t("orders.eyebrow")}</span>
            <h1 className="s-catalog-title">{t("orders.title")}</h1>
            <p className="s-catalog-lead">{t("orders.lead")}</p>
          </div>
          <span className="s-catalog-count">
            {t("orders.count", { count: formatNumber(orders.length, lang) })}
          </span>
        </header>

        {orders.length === 0 ? (
          <section className="s-orders-empty">
            <span className="s-orders-empty-icon" aria-hidden="true">
              <ClipboardList size={28} strokeWidth={1.7} />
            </span>
            <h2>{t("orders.emptyTitle")}</h2>
            <p>{t("orders.emptyText")}</p>
            <Link href="/products" className="s-btn s-btn--primary">
              {t("orders.emptyCta")}
            </Link>
          </section>
        ) : (
          <ul className="s-orders-list">
            {orders.map((order) => {
              const visibleItems = order.items.slice(0, 3);
              const hiddenCount = order.items.length - visibleItems.length;
              return (
                <li key={order.id} className="s-order-card">
                  <div className="s-order-card-head">
                    <div>
                      <span className="s-order-number" dir="ltr">
                        {order.orderNumber}
                      </span>
                      <span className={cn("s-order-status", `is-${order.status}`)}>
                        {t(orderStatusKey(order.status))}
                      </span>
                    </div>
                    <time className="s-order-date" dateTime={order.createdAt}>
                      {formatOrderDate(order.createdAt, lang)}
                    </time>
                  </div>

                  {order.items.length > 0 && (
                    <ul className="s-order-items-preview">
                      {visibleItems.map((item) => (
                        <li key={item.id}>
                          {pick(item.productName, lang)} × {formatNumber(item.quantity, lang)}
                        </li>
                      ))}
                      {hiddenCount > 0 && (
                        <li>{t("orders.moreItems", { count: formatNumber(hiddenCount, lang) })}</li>
                      )}
                    </ul>
                  )}

                  <div className="s-order-card-foot">
                    <div className="s-order-total">
                      <span>{t("orders.total")}</span>
                      <strong>{formatPrice(order.total)}</strong>
                    </div>
                    <Link
                      href={`/orders/${encodeURIComponent(order.id)}`}
                      className="s-btn s-btn--ghost s-btn--sm"
                    >
                      {t("orders.viewDetail")}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
