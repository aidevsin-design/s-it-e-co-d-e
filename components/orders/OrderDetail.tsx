"use client";

import Link from "next/link";
import { CreditCard, ReceiptText, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { cn, formatNumber, pick } from "@/lib/utils";
import type { Order } from "@/lib/types";
import { formatOrderDate, orderStatusKey } from "./order-utils";

function deliveryLabel(kind: string, t: ReturnType<typeof useStore>["t"]): string {
  if (kind === "file") return t("product.delivery.file");
  if (kind === "license") return t("product.delivery.license");
  if (kind === "service") return t("product.delivery.service");
  return kind;
}

export function OrderDetail({ order }: { order: Order }) {
  const { lang, t, formatPrice } = useStore();
  const isPendingPayment = order.status === "pending_payment";

  return (
    <main className="s-orders-page">
      <div className="s-container">
        <nav className="s-breadcrumb" aria-label={t("orders.breadcrumb")}>
          <Link href="/">{t("orders.home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/orders">{t("orders.title")}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" dir="ltr">
            {order.orderNumber}
          </span>
        </nav>

        <header className="s-catalog-head">
          <div>
            <span className="s-eyebrow">{t("orders.eyebrow")}</span>
            <h1 className="s-catalog-title">
              {t("orders.detailTitle")}{" "}
              <span dir="ltr" className="s-order-title-number">
                {order.orderNumber}
              </span>
            </h1>
            <p className="s-order-detail-meta">
              <span className={cn("s-order-status", `is-${order.status}`)}>{t(orderStatusKey(order.status))}</span>
              <span>
                {t("orders.createdAt")}: {formatOrderDate(order.createdAt, lang)}
              </span>
            </p>
          </div>
        </header>

        <div className="s-order-detail-grid">
          <section className="s-order-panel" aria-labelledby="order-items-title">
            <h2 id="order-items-title">
              <ReceiptText size={18} aria-hidden="true" />
              {t("orders.itemsTitle")}
            </h2>
            <ul className="s-order-items-list">
              {order.items.map((item) => (
                <li key={item.id} className="s-order-item">
                  <div className="s-order-item-main">
                    {item.productId ? (
                      <Link
                        href={`/products/${encodeURIComponent(item.productId)}`}
                        className="s-order-item-title"
                      >
                        {pick(item.productName, lang)}
                      </Link>
                    ) : (
                      <span className="s-order-item-title">{pick(item.productName, lang)}</span>
                    )}
                    <div className="s-order-item-meta">
                      <span>
                        {t("orders.unitPrice")}: {formatPrice(item.unitPrice)}
                      </span>
                      <span>
                        {t("orders.quantity")}: {formatNumber(item.quantity, lang)}
                      </span>
                      {item.delivery.length > 0 && (
                        <span>
                          {t("product.delivery")}:{" "}
                          {item.delivery.map((kind) => deliveryLabel(kind, t)).join(lang === "fa" ? "، " : ", ")}
                        </span>
                      )}
                    </div>
                  </div>
                  <strong className="s-order-item-total">{formatPrice(item.lineTotal)}</strong>
                </li>
              ))}
            </ul>
          </section>

          <aside className="s-order-panel" aria-labelledby="order-summary-title">
            <h2 id="order-summary-title">{t("orders.summaryTitle")}</h2>
            <div className="s-order-summary-rows">
              <div className="s-order-summary-row">
                <span>{t("orders.subtotal")}</span>
                <strong>{formatPrice(order.subtotal)}</strong>
              </div>
              {order.discountTotal > 0 && (
                <div className="s-order-summary-row">
                  <span>{t("orders.discount")}</span>
                  <strong>− {formatPrice(order.discountTotal)}</strong>
                </div>
              )}
              <div className="s-order-summary-row is-total">
                <span>{t("orders.total")}</span>
                <strong>{formatPrice(order.total)}</strong>
              </div>
            </div>

            {order.notes && (
              <div className="s-order-notes">
                <span>{t("orders.notes")}</span>
                <p>{order.notes}</p>
              </div>
            )}
          </aside>
        </div>

        {isPendingPayment && (
          <div className="s-order-notice" role="status">
            <CreditCard size={20} aria-hidden="true" />
            <div>
              <strong>{t("orders.paymentTitle")}</strong>
              <p>{t("orders.paymentNote")}</p>
            </div>
          </div>
        )}

        <div className="s-order-actions">
          <Link href="/orders" className="s-btn s-btn--ghost">
            {t("orders.backToOrders")}
          </Link>
          <Link href="/products" className="s-btn s-btn--primary">
            {t("orders.continueShopping")}
          </Link>
          <span className="s-order-secure">
            <ShieldCheck size={15} aria-hidden="true" />
            {t("cart.secure")}
          </span>
        </div>
      </div>
    </main>
  );
}
