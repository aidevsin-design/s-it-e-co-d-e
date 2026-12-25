"use client";

import { Check, Heart, ShieldCheck, ShoppingCart, Star, X, Zap } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { Icon } from "@/lib/icons";
import { formatSalesCount, productUnitLabel, type DeliveryKind } from "@/lib/products";
import type { MessageKey } from "@/lib/i18n";
import { cn, formatNumber, pick } from "@/lib/utils";

const DELIVERY_KEY: Record<DeliveryKind, MessageKey> = {
  file: "product.delivery.file",
  license: "product.delivery.license",
  service: "product.delivery.service",
};

const DELIVERY_ICON: Record<DeliveryKind, "Download" | "KeyRound" | "Server"> = {
  file: "Download",
  license: "KeyRound",
  service: "Server",
};

export function ProductModal() {
  const {
    productId,
    closeProduct,
    getProduct,
    getCategory,
    lang,
    wishlist,
    toggleWishlist,
    addToCart,
    buyNow,
    formatPrice,
    t,
  } = useStore();

  const product = getProduct(productId);
  if (!product) return null;

  const category = getCategory(product.category);
  const name = pick(product.name, lang);
  const inWishlist = wishlist.includes(product.id);

  return (
    <Dialog onClose={closeProduct} labelledBy="product-modal-title" className="s-product-modal">
      <button
        type="button"
        className="s-modal-close s-modal-close--surface"
        onClick={closeProduct}
        aria-label={t("product.close")}
      >
        <X size={19} aria-hidden="true" />
      </button>

      <div className="s-product-modal-grid">
        <div className="s-product-modal-visual">
          <ProductVisual product={product} size="lg" />
          {product.badge && (
            <span className={cn("s-badge s-pmodal-badge", `s-badge--${product.badge.tone}`)}>
              {pick(product.badge.text, lang)}
            </span>
          )}
          <div className="s-pmodal-visual-meta">
            <span>
              <Icon name={category?.icon ?? product.icon} size={15} />
              {category ? pick(category.label, lang) : product.category}
            </span>
            <span className="s-mono" dir="ltr">
              {product.version}
            </span>
          </div>
        </div>

        <div className="s-product-modal-main">
          <div className="s-pmodal-topline">
            <span className="s-pmodal-cat">{category ? pick(category.shortLabel, lang) : product.category}</span>
            <span className="s-rating-pill">
              <Star size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
              {formatNumber(product.rating, lang, 1)}
              <span className="s-pmodal-sales">
                · {formatSalesCount(product.sales, lang)} {t("product.sales")}
              </span>
            </span>
          </div>

          <h2 id="product-modal-title" className="s-pmodal-title">
            {name}
          </h2>
          <p className="s-pmodal-tagline">{pick(product.tagline, lang)}</p>
          <p className="s-pmodal-desc">{pick(product.description, lang)}</p>

          <div className="s-pmodal-section">
            <h3 className="s-pmodal-label">{t("product.delivery")}</h3>
            <div className="s-pmodal-delivery">
              {product.delivery.map((kind) => (
                <span key={kind} className="s-delivery-chip">
                  <Icon name={DELIVERY_ICON[kind]} size={15} />
                  {t(DELIVERY_KEY[kind])}
                </span>
              ))}
              <span className="s-delivery-chip s-delivery-chip--ghost">
                <Icon name="History" size={15} />
                {t("product.version")} {product.version}
              </span>
            </div>
          </div>

          <div className="s-pmodal-section">
            <h3 className="s-pmodal-label">{t("product.features")}</h3>
            <ul className="s-pmodal-features">
              {product.features.map((feature, index) => (
                <li key={index}>
                  <span className="s-check-dot" aria-hidden="true">
                    <Check size={13} strokeWidth={2.8} />
                  </span>
                  {pick(feature, lang)}
                </li>
              ))}
            </ul>
          </div>

          <div className="s-pmodal-buy">
            <div className="s-pmodal-price-block">
              <div className="s-pmodal-price-row">
                <strong className="s-pmodal-price">{formatPrice(product.price)}</strong>
                {product.compareAt && (
                  <del className="s-pmodal-compare" aria-label={t("product.compareLabel")}>
                    {formatPrice(product.compareAt)}
                  </del>
                )}
              </div>
              <span className="s-pmodal-unit">{productUnitLabel(product, lang)}</span>
            </div>
            <div className="s-pmodal-actions">
              <button
                type="button"
                className="s-btn s-btn--primary s-btn--lg"
                onClick={() => {
                  addToCart(product.id);
                  closeProduct();
                }}
              >
                <ShoppingCart size={18} aria-hidden="true" />
                {t("product.addToCart")}
              </button>
              <button type="button" className="s-btn s-btn--ink s-btn--lg" onClick={() => buyNow(product.id)}>
                <Zap size={17} aria-hidden="true" />
                {t("product.buyNow")}
              </button>
              <button
                type="button"
                className={cn("s-icon-btn s-icon-btn--outline s-pmodal-wish", inWishlist && "is-active")}
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={inWishlist}
                aria-label={inWishlist ? t("wishlist.removeLabel") : t("wishlist.addLabel")}
              >
                <Heart size={19} fill={inWishlist ? "currentColor" : "none"} aria-hidden="true" />
              </button>
            </div>
            <p className="s-pmodal-guarantee">
              <Zap size={15} aria-hidden="true" />
              {t("product.guarantee")}
              <span aria-hidden="true">·</span>
              <ShieldCheck size={15} aria-hidden="true" />
              {t("product.support")}
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
