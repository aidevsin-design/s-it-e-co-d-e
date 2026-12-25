"use client";

import Link from "next/link";
import { Check, Heart, ShieldCheck, ShoppingCart, Star, Zap } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { Icon } from "@/lib/icons";
import type { MessageKey } from "@/lib/i18n";
import {
  formatSalesCount,
  productUnitLabel,
  type CategoryInfo,
  type DeliveryKind,
  type Product,
} from "@/lib/products";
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

type ProductDetailProps = {
  product: Product;
  category: CategoryInfo | null;
  related: Product[];
};

export function ProductDetail({ product, category, related }: ProductDetailProps) {
  const { lang, t, formatPrice, addToCart, buyNow, toggleWishlist, wishlist } = useStore();
  const inWishlist = wishlist.includes(product.id);
  const name = pick(product.name, lang);
  const description = pick(product.description, lang) || pick(product.tagline, lang);
  const sellerName = product.sellerName ? pick(product.sellerName, lang) : "";

  return (
    <main id="main-content" className="s-main s-pdp">
      <div className="s-container">
        <nav className="s-breadcrumb" aria-label={t("catalog.breadcrumbProducts")}>
          <Link href="/">{t("catalog.breadcrumbHome")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/products">{t("catalog.breadcrumbProducts")}</Link>
          {category && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/categories/${encodeURIComponent(category.key)}`}>
                {pick(category.label, lang)}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{name}</span>
        </nav>

        <div className="s-pdp-grid">
          <div className="s-pdp-visual-card">
            <ProductVisual product={product} size="lg" />
            {product.badge && (
              <span className={cn("s-badge s-pdp-badge", `s-badge--${product.badge.tone}`)}>
                {pick(product.badge.text, lang)}
              </span>
            )}
            <div className="s-pdp-visual-meta">
              {category && (
                <Link href={`/categories/${encodeURIComponent(category.key)}`} className="s-pdp-cat-link">
                  <Icon name={category.icon} size={15} />
                  {pick(category.label, lang)}
                </Link>
              )}
              <span className="s-mono" dir="ltr">
                {product.version}
              </span>
            </div>
          </div>

          <div className="s-pdp-info">
            <div className="s-pdp-topline">
              {category && (
                <Link href={`/categories/${encodeURIComponent(category.key)}`} className="s-pmodal-cat">
                  {pick(category.shortLabel, lang)}
                </Link>
              )}
              <span className="s-rating-pill">
                <Star size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                {formatNumber(product.rating, lang, 1)}
                <span className="s-pmodal-sales">
                  · {formatSalesCount(product.sales, lang)} {t("product.sales")}
                </span>
              </span>
            </div>

            <h1 className="s-pdp-title">{name}</h1>
            <p className="s-pdp-tagline">{pick(product.tagline, lang)}</p>
            {sellerName && (
              <p className="s-pdp-seller">{t("product.soldBy", { name: sellerName })}</p>
            )}

            <div className="s-pdp-stats">
              <div className="s-pdp-stat">
                <strong>{formatSalesCount(product.sales, lang)}</strong>
                <span>{t("product.stats.sales")}</span>
              </div>
              <div className="s-pdp-stat">
                <strong>{formatNumber(product.rating, lang, 1)}</strong>
                <span>{t("product.stats.rating")}</span>
              </div>
              <div className="s-pdp-stat">
                <strong dir="ltr">{product.version}</strong>
                <span>{t("product.stats.version")}</span>
              </div>
            </div>

            <div className="s-pmodal-section">
              <h2 className="s-pmodal-label">{t("product.delivery")}</h2>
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

            <div className="s-pmodal-buy s-pdp-buy">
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
                  onClick={() => addToCart(product.id)}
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

        <div className="s-pdp-details">
          <section className="s-pdp-panel">
            <h2 className="s-pdp-panel-title">{t("product.description")}</h2>
            <p className="s-pdp-description">{description}</p>
            {product.tags.length > 0 && (
              <div className="s-pdp-tags">
                <span className="s-pdp-tags-label">{t("product.tags")}:</span>
                {product.tags.map((tag, index) => (
                  <span key={index} className="s-pdp-tag">
                    {pick(tag, lang)}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="s-pdp-panel">
            <h2 className="s-pdp-panel-title">{t("product.features")}</h2>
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
          </section>
        </div>

        {related.length > 0 && (
          <section className="s-pdp-related" aria-labelledby="related-title">
            <div className="s-section-head-row">
              <div>
                <span className="s-eyebrow">{category ? pick(category.shortLabel, lang) : t("catalog.categoryLabel")}</span>
                <h2 id="related-title" className="s-section-title">
                  {t("product.related")}
                </h2>
              </div>
              <Link href="/products" className="s-btn s-btn--ghost">
                {t("product.backToProducts")}
              </Link>
            </div>
            <div className="s-product-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
