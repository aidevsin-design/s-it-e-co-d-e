"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useRef, useState } from "react";
import { Minus, Plus, ShieldCheck, ShoppingCart, Trash2, X, Zap } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { productUnitLabel } from "@/lib/products";
import { formatNumber, pick } from "@/lib/utils";

export function CartDrawer() {
  const router = useRouter();
  const {
    lang,
    user,
    isPreview,
    cart,
    cartCount,
    cartSubtotal,
    closeCart,
    openAuth,
    clearCart,
    updateCartQty,
    removeFromCart,
    getProduct,
    getCategory,
    formatPrice,
    t,
    toast,
  } = useStore();
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const goToProducts = () => {
    closeCart();
    window.setTimeout(() => {
      const target = document.getElementById("products");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }, 80);
  };

  const placeOrder = async () => {
    if (submittingRef.current) return;
    if (isPreview) {
      toast(t("cart.checkoutPreview"), "info");
      return;
    }
    if (!user) {
      closeCart();
      openAuth("login");
      toast(t("cart.checkoutLogin"), "info");
      return;
    }
    if (cart.length === 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    setCheckoutError(null);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: cart.map((line) => ({ productId: line.id, quantity: line.qty })),
        }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (response.status === 401) {
        closeCart();
        openAuth("login");
        toast(t("cart.checkoutLogin"), "info");
        return;
      }
      if (!response.ok) {
        const message =
          typeof data === "object" && data !== null && "error" in data && typeof (data as { error?: unknown }).error === "string"
            ? (data as { error: string }).error
            : t("cart.checkoutError");
        setCheckoutError(message);
        return;
      }
      const orderId =
        typeof data === "object" && data !== null && "order" in data
          ? (data as { order?: { id?: unknown } }).order?.id
          : undefined;
      clearCart();
      closeCart();
      setCheckoutError(null);
      toast(t("cart.checkoutSuccess", { id: typeof orderId === "string" ? orderId : "-" }), "success");
      router.refresh();
    } catch {
      setCheckoutError(t("cart.checkoutError"));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Dialog onClose={closeCart} variant="drawer-end" labelledBy="cart-drawer-title" className="s-drawer s-cart-drawer">
      <header className="s-drawer-head">
        <div className="s-drawer-heading">
          <span className="s-drawer-icon" aria-hidden="true">
            <ShoppingCart size={19} strokeWidth={1.9} />
          </span>
          <div>
            <h2 id="cart-drawer-title" className="s-drawer-title">
              {t("cart.title")}
            </h2>
            <p className="s-drawer-sub">{t("cart.count", { count: formatNumber(cartCount, lang) })}</p>
          </div>
        </div>
        <button type="button" className="s-icon-btn s-drawer-close" onClick={closeCart} aria-label={t("common.close")}>
          <X size={19} aria-hidden="true" />
        </button>
      </header>

      {cart.length === 0 ? (
        <div className="s-drawer-empty">
          <span className="s-empty-icon" aria-hidden="true">
            <ShoppingCart size={30} strokeWidth={1.6} />
          </span>
          <h3>{t("cart.emptyTitle")}</h3>
          <p>{t("cart.emptyText")}</p>
          <button type="button" className="s-btn s-btn--primary" onClick={goToProducts}>
            {t("cart.emptyCta")}
          </button>
        </div>
      ) : (
        <>
          <div className="s-drawer-body">
            <ul className="s-cart-list">
              {cart.map((line) => {
                const product = getProduct(line.id);
                if (!product) return null;
                const category = getCategory(product.category);
                return (
                  <li key={line.id} className="s-cart-item">
                    <ProductVisual product={product} size="sm" className="s-cart-thumb" />
                    <div className="s-cart-info">
                      <Link
                        href={`/products/${encodeURIComponent(product.id)}`}
                        className="s-cart-item-title"
                        onClick={closeCart}
                      >
                        {pick(product.name, lang)}
                      </Link>
                      <p className="s-cart-item-meta">
                        <span>{category ? pick(category.shortLabel, lang) : product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{productUnitLabel(product, lang)}</span>
                      </p>
                      <div className="s-cart-item-bottom">
                        <div className="s-qty" role="group" aria-label={t("cart.qty")}>
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.id, line.qty - 1)}
                            disabled={line.qty <= 1}
                            aria-label={t("cart.decrease")}
                          >
                            <Minus size={14} aria-hidden="true" />
                          </button>
                          <span aria-live="polite">{formatNumber(line.qty, lang)}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.id, line.qty + 1)}
                            disabled={line.qty >= 9}
                            aria-label={t("cart.increase")}
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <span className="s-cart-line-total">
                          {formatPrice(product.price * line.qty)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="s-cart-remove"
                      onClick={() => removeFromCart(line.id)}
                      aria-label={`${t("cart.remove")}: ${pick(product.name, lang)}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="s-drawer-assurance">
              <Zap size={15} aria-hidden="true" />
              {t("product.guarantee")}
            </p>
          </div>

          <footer className="s-drawer-foot">
            <div className="s-cart-summary-row">
              <span>{t("cart.subtotal")}</span>
              <strong>{formatPrice(cartSubtotal)}</strong>
            </div>
            <p className="s-cart-note">{t("cart.checkoutNote")}</p>
            {checkoutError ? (
              <p className="s-cart-error" role="alert">
                {checkoutError}
              </p>
            ) : null}
            <button
              type="button"
              className="s-btn s-btn--primary s-btn--lg s-btn--block"
              onClick={placeOrder}
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? t("cart.checkoutSubmitting") : t("cart.checkout")}
            </button>
            <button type="button" className="s-btn s-btn--ghost s-btn--block" onClick={closeCart}>
              {t("cart.continue")}
            </button>
            <p className="s-cart-secure">
              <ShieldCheck size={15} aria-hidden="true" />
              {t("cart.secure")}
            </p>
          </footer>
        </>
      )}
    </Dialog>
  );
}
