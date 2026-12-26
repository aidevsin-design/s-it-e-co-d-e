"use client";

import Link from "next/link";
import { ArrowRight, Printer, ReceiptText } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { OrderInvoice } from "@/lib/orders/invoice";
import { cn, formatNumber, pick } from "@/lib/utils";
import { formatOrderDate, orderStatusKey } from "./order-utils";

const DELIVERY_KEYS = {
  file: "product.delivery.file",
  license: "product.delivery.license",
  service: "product.delivery.service",
} as const;

function deliveryLabel(kind: string, t: ReturnType<typeof useStore>["t"]): string {
  const key = DELIVERY_KEYS[kind as keyof typeof DELIVERY_KEYS];
  return key ? t(key) : kind;
}

/**
 * سند قابل چاپ سفارش (پیش‌فاکتور یا رسید پرداخت).
 * چاپ/ذخیره PDF از پنجره چاپ خود مرورگر انجام می‌شود؛ هیچ خروجی جعلی یا دستکاری‌شده‌ای ساخته نمی‌شود
 * و اطلاعات نمایش‌داده‌شده همان داده واقعی سفارش/تراکنش است.
 */
export function OrderInvoiceView({ invoice }: { invoice: OrderInvoice }) {
  const { lang, t, formatPrice } = useStore();
  const isReceipt = invoice.kind === "receipt";
  const headingKey = isReceipt ? "orders.invoice.receiptHeading" : "orders.invoice.proformaHeading";
  const titleKey = isReceipt ? "orders.invoice.receiptTitle" : "orders.invoice.proformaTitle";
  const orderHref = `/orders/${encodeURIComponent(invoice.orderId)}`;
  const joinLabel = lang === "fa" ? "، " : ", ";

  return (
    <main className="s-invoice-page">
      <div className="s-container">
        <nav className="s-breadcrumb s-no-print" aria-label={t("orders.breadcrumb")}>
          <Link href="/">{t("orders.home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/orders">{t("orders.title")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={orderHref}>{invoice.orderNumber}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t(titleKey)}</span>
        </nav>

        <div className="s-invoice-toolbar s-no-print">
          <Link href={orderHref} className="s-btn s-btn--ghost s-btn--sm">
            <ArrowRight size={16} aria-hidden="true" />
            {t("orders.invoice.backToOrder")}
          </Link>
          <button type="button" className="s-btn s-btn--primary s-btn--sm" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            {t("orders.invoice.print")}
          </button>
        </div>

        <article className="s-invoice-doc" aria-labelledby="invoice-title">
          <header className="s-invoice-head">
            <div className="s-invoice-brand">
              <span className="s-invoice-brand-mark" aria-hidden="true">
                <ReceiptText size={20} />
              </span>
              <div>
                <span className="s-eyebrow">{t("orders.invoice.eyebrow")}</span>
                <h1 id="invoice-title">{t(headingKey)}</h1>
              </div>
            </div>
            <div className="s-invoice-head-meta">
              <span className="s-invoice-number" dir="ltr">
                {invoice.invoiceNumber}
              </span>
              <span className={cn("s-order-status", `is-${invoice.orderStatus}`)}>
                {t(orderStatusKey(invoice.orderStatus))}
              </span>
            </div>
          </header>

          <p className={cn("s-invoice-notice", isReceipt ? "is-receipt" : "is-proforma")}>
            {t(isReceipt ? "orders.invoice.receiptNote" : "orders.invoice.proformaNote")}
          </p>

          <dl className="s-invoice-meta">
            <div>
              <dt>{t("orders.invoice.invoiceNumber")}</dt>
              <dd dir="ltr">{invoice.invoiceNumber}</dd>
            </div>
            <div>
              <dt>{t("orders.invoice.orderNumber")}</dt>
              <dd dir="ltr">{invoice.orderNumber}</dd>
            </div>
            <div>
              <dt>{t("orders.invoice.orderDate")}</dt>
              <dd>{formatOrderDate(invoice.orderCreatedAt, lang)}</dd>
            </div>
            {invoice.paidAt && (
              <div>
                <dt>{t("orders.invoice.paidAt")}</dt>
                <dd>{formatOrderDate(invoice.paidAt, lang)}</dd>
              </div>
            )}
          </dl>

          <div className="s-invoice-parties">
            <section className="s-invoice-party">
              <h2>{t("orders.invoice.seller")}</h2>
              <strong>{t("orders.invoice.sellerName")}</strong>
            </section>
            <section className="s-invoice-party">
              <h2>{t("orders.invoice.buyer")}</h2>
              <strong>{pick(invoice.customer.name, lang)}</strong>
              {invoice.customer.email && <span dir="ltr">{invoice.customer.email}</span>}
              {invoice.customer.phone && <span dir="ltr">{invoice.customer.phone}</span>}
            </section>
          </div>

          <div className="s-invoice-table-wrap">
            <table className="s-invoice-table">
              <thead>
                <tr>
                  <th scope="col">{t("orders.invoice.rowColumn")}</th>
                  <th scope="col">{t("orders.invoice.itemColumn")}</th>
                  <th scope="col">{t("orders.quantity")}</th>
                  <th scope="col">{t("orders.unitPrice")}</th>
                  <th scope="col">{t("orders.invoice.lineColumn")}</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id}>
                    <td>{formatNumber(index + 1, lang)}</td>
                    <td>
                      <strong>{pick(item.productName, lang)}</strong>
                      {item.delivery.length > 0 && (
                        <small>
                          {t("product.delivery")}: {item.delivery.map((kind) => deliveryLabel(kind, t)).join(joinLabel)}
                        </small>
                      )}
                    </td>
                    <td>{formatNumber(item.quantity, lang)}</td>
                    <td>{formatPrice(item.unitPrice)}</td>
                    <td>
                      <strong>{formatPrice(item.lineTotal)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="s-invoice-summary">
            <div className="s-invoice-summary-rows">
              <div>
                <span>{t("orders.subtotal")}</span>
                <strong>{formatPrice(invoice.subtotal)}</strong>
              </div>
              {invoice.discountTotal > 0 && (
                <div>
                  <span>{t("orders.discount")}</span>
                  <strong>− {formatPrice(invoice.discountTotal)}</strong>
                </div>
              )}
              <div className="is-total">
                <span>{t("orders.total")}</span>
                <strong>{formatPrice(invoice.total)}</strong>
              </div>
            </div>

            <section className="s-invoice-payment" aria-labelledby="invoice-payment-title">
              <h2 id="invoice-payment-title">{t("orders.invoice.paymentTitle")}</h2>
              {invoice.payment ? (
                <dl className="s-invoice-payment-rows">
                  <div>
                    <dt>{t("orders.invoice.gateway")}</dt>
                    <dd dir="ltr">{invoice.payment.provider}</dd>
                  </div>
                  <div>
                    <dt>{t("orders.invoice.reference")}</dt>
                    <dd dir="ltr">{invoice.payment.providerReference ?? "—"}</dd>
                  </div>
                  {invoice.payment.paidAt && (
                    <div>
                      <dt>{t("orders.invoice.paidAt")}</dt>
                      <dd>{formatOrderDate(invoice.payment.paidAt, lang)}</dd>
                    </div>
                  )}
                  <div className="is-amount">
                    <dt>{t("orders.invoice.paidAmount")}</dt>
                    <dd>{formatPrice(invoice.payment.amount)}</dd>
                  </div>
                </dl>
              ) : isReceipt ? (
                <p className="s-invoice-payment-note">{t("orders.invoice.paymentMissing")}</p>
              ) : invoice.orderStatus === "pending_payment" ? (
                <p className="s-invoice-payment-note">{t("orders.invoice.paymentPending")}</p>
              ) : (
                <p className="s-invoice-payment-note">
                  {t("orders.invoice.paymentNotPaid", { status: t(orderStatusKey(invoice.orderStatus)) })}
                </p>
              )}
            </section>
          </div>

          {invoice.notes && (
            <div className="s-invoice-notes">
              <span>{t("orders.notes")}</span>
              <p>{invoice.notes}</p>
            </div>
          )}

          <footer className="s-invoice-foot">
            <p>{t("orders.invoice.autoNote")}</p>
            <p>{t("orders.invoice.notOfficialNote")}</p>
            <p className="s-invoice-print-hint s-no-print">{t("orders.invoice.printHint")}</p>
          </footer>
        </article>
      </div>
    </main>
  );
}
