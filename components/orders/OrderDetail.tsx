"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { PaymentPanelView } from "@/lib/payments/panel";
import { cn, formatNumber, pick } from "@/lib/utils";
import type { DeliverableStatus, DeliverableView, Order } from "@/lib/types";
import { OrderCancelButton } from "./OrderCancelButton";
import { OrderPaymentPanel } from "./OrderPaymentPanel";
import { formatOrderDate, orderStatusKey } from "./order-utils";

function deliveryLabel(kind: string, t: ReturnType<typeof useStore>["t"]): string {
  if (kind === "file") return t("product.delivery.file");
  if (kind === "license") return t("product.delivery.license");
  if (kind === "service") return t("product.delivery.service");
  return kind;
}

const DELIVERABLE_STATUS_KEYS = {
  pending: "orders.deliverable.status.pending",
  available: "orders.deliverable.status.available",
  delivered: "orders.deliverable.status.delivered",
  revoked: "orders.deliverable.status.revoked",
} as const satisfies Record<DeliverableStatus, string>;

function DeliverableBody({ item }: { item: DeliverableView }) {
  const { t } = useStore();
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  if (item.status === "revoked") {
    return <p className="s-deliverable-note">{t("orders.deliverable.revokedNote")}</p>;
  }
  if (item.status === "pending") {
    return <p className="s-deliverable-note">{t("orders.deliverable.pendingNote")}</p>;
  }

  if (item.type === "file") {
    if (!item.downloadUrl) {
      return <p className="s-deliverable-note">{t("orders.deliverable.pendingNote")}</p>;
    }
    return (
      <div className="s-deliverable-body">
        <div className="s-deliverable-actions">
          <a className="s-btn s-btn--primary" href={item.downloadUrl}>
            <Download size={16} aria-hidden="true" />
            {t("orders.deliverable.download")}
          </a>
        </div>
        <p className="s-deliverable-note">{t("orders.deliverable.downloadHint")}</p>
      </div>
    );
  }

  if (item.type === "license") {
    if (!item.licenseKey) {
      return <p className="s-deliverable-note">{t("orders.deliverable.pendingNote")}</p>;
    }
    const copyKey = async () => {
      try {
        await navigator.clipboard.writeText(item.licenseKey ?? "");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        /* کپی ناموفق؛ کلید همچنان قابل مشاهده است */
      }
    };
    return (
      <div className="s-deliverable-body">
        <div className="s-deliverable-license-head">
          <KeyRound size={15} aria-hidden="true" />
          <span>{t("orders.deliverable.licenseKey")}</span>
        </div>
        {revealed ? (
          <div className="s-deliverable-key-row">
            <code className="s-deliverable-key" dir="ltr">
              {item.licenseKey}
            </code>
            <button type="button" className="s-deliverable-copy" onClick={copyKey}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? t("orders.deliverable.copied") : t("orders.deliverable.copy")}
            </button>
          </div>
        ) : (
          <p className="s-deliverable-note">••••-••••-••••-••••</p>
        )}
        <div className="s-deliverable-actions">
          <button
            type="button"
            className="s-btn s-btn--ghost"
            aria-expanded={revealed}
            onClick={() => setRevealed((prev) => !prev)}
          >
            {revealed ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            {revealed ? t("orders.deliverable.hide") : t("orders.deliverable.reveal")}
          </button>
        </div>
      </div>
    );
  }

  if (!item.serviceNote) {
    return <p className="s-deliverable-note">{t("orders.deliverable.pendingNote")}</p>;
  }
  return (
    <div className="s-deliverable-body">
      <div className="s-deliverable-license-head">
        <span>{t("orders.deliverable.serviceNote")}</span>
      </div>
      <p className="s-deliverable-service-note">{item.serviceNote}</p>
    </div>
  );
}

export function OrderDetail({
  order,
  deliverables = [],
  paymentPanel,
}: {
  order: Order;
  deliverables?: DeliverableView[];
  paymentPanel: PaymentPanelView;
}) {
  const { lang, t, formatPrice } = useStore();
  const isPendingPayment = order.status === "pending_payment";
  const showDeliverables = order.status === "paid" || deliverables.length > 0;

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

        {showDeliverables && (
          <section className="s-order-panel s-order-deliverables" aria-labelledby="order-deliverables-title">
            <h2 id="order-deliverables-title">
              <PackageCheck size={18} aria-hidden="true" />
              {t("orders.deliverablesTitle")}
            </h2>
            <p className="s-order-deliverables-note">{t("orders.deliverablesNote")}</p>
            {deliverables.length === 0 ? (
              <p className="s-deliverable-note">{t("orders.deliverablesEmpty")}</p>
            ) : (
              <ul className="s-deliverable-list">
                {deliverables.map((item) => (
                  <li key={item.id} className={cn("s-deliverable", `is-${item.status}`)}>
                    <div className="s-deliverable-head">
                      <div className="s-deliverable-title-row">
                        <strong className="s-deliverable-title">{item.title}</strong>
                        <span className="s-deliverable-type">{deliveryLabel(item.type, t)}</span>
                      </div>
                      <span className={cn("s-deliverable-status", `is-${item.status}`)}>
                        {t(DELIVERABLE_STATUS_KEYS[item.status])}
                      </span>
                    </div>
                    <DeliverableBody item={item} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <OrderPaymentPanel orderId={order.id} orderStatus={order.status} view={paymentPanel} />
        {isPendingPayment && <OrderCancelButton orderId={order.id} orderNumber={order.orderNumber} />}

        <div className="s-order-actions">
          <Link href="/orders" className="s-btn s-btn--ghost">
            {t("orders.backToOrders")}
          </Link>
          <Link
            href={`/orders/${encodeURIComponent(order.id)}/invoice`}
            className="s-btn s-btn--ghost"
          >
            <ReceiptText size={16} aria-hidden="true" />
            {t(order.status === "paid" ? "orders.invoice.viewReceipt" : "orders.invoice.viewProforma")}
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
