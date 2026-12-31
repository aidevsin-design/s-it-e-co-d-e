"use client";

import Link from "next/link";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { Icon } from "@/lib/icons";
import { formatSalesCount, productPath, productUnitLabel, type Product } from "@/lib/products";
import { cn, pick, randomImage } from "@/lib/utils";

export function ProductCard({ product }: { product: Product }) {
  const { lang, t, formatPrice, addToCart, toggleWishlist, wishlist, getCategory } = useStore();
  const category = getCategory(product.category);
  const inWish = wishlist.includes(product.id);
  const categoryLabel = category ? pick(category.shortLabel, lang) : product.category;

  return (
    <article className="s-product-card">
      <div className="s-product-media">
        <ProductVisual product={product} image={randomImage(product.id)} />
        <div className="s-product-badge-wrap">
          {product.badge && (
            <span className={cn("s-badge", `s-badge--${product.badge.tone}`)}>{pick(product.badge.text, lang)}</span>
          )}
        </div>
        <button
          type="button"
          className={cn("s-product-wish", inWish && "is-active")}
          aria-label={inWish ? t("wishlist.removeLabel") : t("wishlist.addLabel")}
          aria-pressed={inWish}
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart size={18} fill={inWish ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="s-product-body">
        <div className="s-product-top">
          <span className="s-product-cat">{categoryLabel}</span>
          <span className="s-product-rating">
            <Star size={13} fill="currentColor" stroke="none" />{" "}
            {product.rating.toLocaleString(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 1 })}
          </span>
        </div>
        <h3 className="s-product-name">
          <Link href={productPath(product.id)} className="s-product-name-link">
            {pick(product.name, lang)}
          </Link>
        </h3>
        <p className="s-product-desc">{pick(product.tagline, lang)}</p>
        <div className="s-product-meta">
          <span className="s-product-meta-pill">
            <Icon name="Download" size={14} />
            {formatSalesCount(product.sales, lang)} {t("product.sales")}
          </span>
          <span className="s-product-meta-pill">
            <Icon name="Clock" size={14} />
            {product.version}
          </span>
        </div>
        <div className="s-product-bottom">
          <div className="s-product-price-wrap">
            <span className="s-product-price">{formatPrice(product.price)}</span>
            {product.compareAt ? (
              <span className="s-product-compare">{formatPrice(product.compareAt)}</span>
            ) : (
              <span className="s-product-unit">{productUnitLabel(product, lang)}</span>
            )}
          </div>
          <button
            type="button"
            className="s-btn s-btn--primary s-btn--sm s-product-buy"
            onClick={() => addToCart(product.id)}
          >
            <ShoppingCart size={15} aria-hidden="true" />
            <span>{t("product.addToCart")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
