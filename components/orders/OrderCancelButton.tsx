"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";

/**
 * لغو سفارش در انتظار پرداخت توسط خود خریدار (با تأیید دو مرحله‌ای).
 * پس از لغو موفق، صفحه از سرور تازه‌سازی می‌شود تا وضعیت و یادداشت‌ها هم‌گام شوند.
 */
export function OrderCancelButton({ orderId, orderNumber }: { orderId: string; orderNumber: string }) {
  const router = useRouter();
  const { t, toast } = useStore();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelOrder = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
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
            : t("orders.cancel.error");
        setConfirming(false);
        if (response.status === 409 || response.status === 404) {
          // وضعیت سمت سرور تغییر کرده؛ پیام سرور را نشان می‌دهیم و صفحه را هم‌گام می‌کنیم.
          toast(message, "info");
          router.refresh();
        } else {
          setError(message);
        }
        return;
      }
      toast(t("orders.cancel.success", { orderNumber }), "success");
      setConfirming(false);
      router.refresh();
    } catch {
      setError(t("orders.cancel.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="s-cancel-order" data-cancel-state={confirming ? "confirming" : "idle"}>
      {!confirming ? (
        <div className="s-cancel-order-row">
          <p className="s-cancel-order-note">{t("orders.cancel.note")}</p>
          <button
            type="button"
            className="s-btn s-btn--ghost s-btn--sm s-cancel-order-open"
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
          >
            <Ban size={15} aria-hidden="true" />
            {t("orders.cancel.action")}
          </button>
        </div>
      ) : (
        <div className="s-cancel-order-confirm" role="group" aria-labelledby="cancel-order-title">
          <div className="s-cancel-order-copy">
            <strong id="cancel-order-title">{t("orders.cancel.confirmTitle")}</strong>
            <p>{t("orders.cancel.confirmText", { orderNumber })}</p>
          </div>
          <div className="s-cancel-order-actions">
            <button type="button" className="s-btn s-btn--danger s-btn--sm" onClick={cancelOrder} disabled={busy}>
              <Ban size={15} aria-hidden="true" />
              {busy ? t("orders.cancel.submitting") : t("orders.cancel.confirm")}
            </button>
            <button
              type="button"
              className="s-btn s-btn--ghost s-btn--sm"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              <X size={15} aria-hidden="true" />
              {t("orders.cancel.dismiss")}
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="s-cancel-order-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
