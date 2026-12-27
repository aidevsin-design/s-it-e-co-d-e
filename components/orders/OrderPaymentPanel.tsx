"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, ExternalLink } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { PaymentPanelIntent, PaymentPanelView } from "@/lib/payments/panel";
import { isSafePaymentRedirectUrl } from "@/lib/payments/url";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatOrderDate, orderStatusKey } from "./order-utils";

const INTENT_STATUS_KEYS = {
  pending: "orders.paymentPanel.intentStatus.pending",
  paid: "orders.paymentPanel.intentStatus.paid",
  failed: "orders.paymentPanel.intentStatus.failed",
  cancelled: "orders.paymentPanel.intentStatus.cancelled",
} as const;

function IntentSummary({ intent, orderStatus }: { intent: PaymentPanelIntent; orderStatus: OrderStatus }) {
  const { lang, t, formatPrice } = useStore();
  const isPaidIntent = intent.status === "paid";

  return (
    <div className="s-payment-attempt" data-intent-status={intent.status}>
      <div className="s-payment-attempt-head">
        <span>{t("orders.paymentPanel.lastAttempt")}</span>
        <span className={cn("s-payment-intent-status", `is-${intent.status}`)}>
          {t(INTENT_STATUS_KEYS[intent.status])}
        </span>
      </div>
      <dl className="s-payment-attempt-rows">
        <div>
          <dt>{t("orders.paymentPanel.gatewayLabel")}</dt>
          <dd dir="ltr">{intent.provider}</dd>
        </div>
        <div>
          <dt>{t("orders.paymentPanel.attemptAmount")}</dt>
          <dd>{formatPrice(intent.amount)}</dd>
        </div>
        <div>
          <dt>{t(isPaidIntent ? "orders.invoice.paidAt" : "orders.paymentPanel.attemptDate")}</dt>
          <dd>{formatOrderDate(isPaidIntent && intent.paidAt ? intent.paidAt : intent.createdAt, lang)}</dd>
        </div>
      </dl>
      {orderStatus === "pending_payment" && intent.status === "failed" && (
        <p className="s-payment-hint">{t("orders.paymentPanel.lastFailedHint")}</p>
      )}
      {orderStatus === "pending_payment" && intent.status === "cancelled" && (
        <p className="s-payment-hint">{t("orders.paymentPanel.lastCancelledHint")}</p>
      )}
    </div>
  );
}

/**
 * پنل وضعیت پرداخت صفحه سفارش. تا وقتی درگاه واقعی فعال نشده، وضعیت «غیرفعال» را
 * صادقانه نشان می‌دهد و دکمه پرداخت غیرفعال است؛ هیچ تراکنش یا ریدایرکت جعلی ساخته نمی‌شود.
 */
export function OrderPaymentPanel({
  orderId,
  orderStatus,
  view,
}: {
  orderId: string;
  orderStatus: OrderStatus;
  view: PaymentPanelView;
}) {
  const router = useRouter();
  const { t } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { availability, latestIntent } = view;
  const isPending = orderStatus === "pending_payment";
  const isPaid = orderStatus === "paid";
  const canPay = view.canPay && isPending;

  const startPayment = async () => {
    if (busy || !canPay) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/payment`, {
        method: "POST",
        credentials: "same-origin",
      });
      const data: unknown = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/orders/${orderId}`)}`);
        return;
      }
      if (!response.ok) {
        const message =
          typeof data === "object" && data !== null && "error" in data && typeof (data as { error?: unknown }).error === "string"
            ? (data as { error: string }).error
            : t("orders.paymentPanel.payError");
        setError(message);
        return;
      }
      const redirectUrl =
        typeof data === "object" && data !== null && "redirectUrl" in data
          ? (data as { redirectUrl?: unknown }).redirectUrl
          : null;
      if (!isSafePaymentRedirectUrl(redirectUrl)) {
        setError(t("orders.paymentPanel.invalidRedirect"));
        return;
      }
      // هدایت به درگاه بیرونیِ اعتبارسنجی‌شده (نه مسیر داخلی Next.js)
      window.location.assign(redirectUrl);
    } catch {
      setError(t("orders.paymentPanel.payError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="s-order-panel s-order-payment"
      aria-labelledby="order-payment-title"
      data-payment-enabled={availability.enabled ? "true" : "false"}
    >
      <h2 id="order-payment-title">
        <CreditCard size={18} aria-hidden="true" />
        {t("orders.paymentPanel.title")}
      </h2>

      {isPaid ? (
        <div className="s-payment-state is-paid">
          <p className="s-payment-lead">{t("orders.paymentPanel.paidNote")}</p>
          {latestIntent?.status === "paid" ? (
            <IntentSummary intent={latestIntent} orderStatus={orderStatus} />
          ) : (
            <p className="s-payment-hint">{t("orders.paymentPanel.paidNoIntent")}</p>
          )}
        </div>
      ) : isPending ? (
        <div className="s-payment-state is-pending">
          {latestIntent && <IntentSummary intent={latestIntent} orderStatus={orderStatus} />}
          {availability.enabled ? (
            canPay ? (
              <div className="s-payment-actions">
                <button type="button" className="s-btn s-btn--primary" onClick={startPayment} disabled={busy}>
                  <ExternalLink size={16} aria-hidden="true" />
                  {busy ? t("orders.paymentPanel.redirecting") : t("orders.paymentPanel.payNow")}
                </button>
                <p className="s-payment-hint">{t("orders.paymentPanel.payHint")}</p>
              </div>
            ) : null
          ) : (
            <>
              <div className="s-order-notice s-payment-notice" role="status">
                <CreditCard size={20} aria-hidden="true" />
                <div>
                  <strong>{t("orders.paymentTitle")}</strong>
                  <p>{t("orders.paymentNote")}</p>
                  <p className="s-payment-gateway-meta">
                    {t("orders.paymentPanel.gatewayLabel")}: <code dir="ltr">{availability.provider}</code>{" "}
                    <span className="s-payment-gateway-state is-off">
                      {t("orders.paymentPanel.gatewayDisabled")}
                    </span>
                    {availability.reason && (
                      <code dir="ltr" className="s-payment-reason">
                        {availability.reason}
                      </code>
                    )}
                  </p>
                </div>
              </div>
              <div className="s-payment-actions">
                <button
                  type="button"
                  className="s-btn s-btn--primary"
                  disabled
                  aria-disabled="true"
                  data-payment-disabled="true"
                >
                  <CreditCard size={16} aria-hidden="true" />
                  {t("orders.paymentPanel.payNow")}
                </button>
                <p className="s-payment-hint">{t("orders.paymentPanel.disabledHint")}</p>
              </div>
            </>
          )}
          {error && (
            <p className="s-payment-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="s-payment-state is-closed">
          <p className="s-payment-lead">
            {t("orders.paymentPanel.notPayable", { status: t(orderStatusKey(orderStatus)) })}
          </p>
          {latestIntent && <IntentSummary intent={latestIntent} orderStatus={orderStatus} />}
        </div>
      )}
    </section>
  );
}
