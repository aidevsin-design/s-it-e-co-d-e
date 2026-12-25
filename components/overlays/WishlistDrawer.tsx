"use client";

import Link from "next/link";
import { Heart, ShoppingCart, Trash2, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { formatNumber, pick } from "@/lib/utils";

export function WishlistDrawer() {
  const {
    lang,
    wishlist,
    closeWishlist,
    getProduct,
    getCategory,
    moveWishlistToCart,
    removeFromWishlist,
    formatPrice,
    t,
  } = useStore();

  const items = wishlist.map((id) => getProduct(id)).filter((product) => product !== undefined);

  const goToProducts = () => {
    closeWishlist();
    window.setTimeout(() => {
      const target = document.getElementById("products");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }, 80);
  };

  return (
    <Dialog
      onClose={closeWishlist}
      variant="drawer-end"
      labelledBy="wishlist-drawer-title"
      className="s-drawer s-wishlist-drawer"
    >
      <header className="s-drawer-head">
        <div className="s-drawer-heading">
          <span className="s-drawer-icon s-drawer-icon--heart" aria-hidden="true">
            <Heart size={19} strokeWidth={1.9} />
          </span>
          <div>
            <h2 id="wishlist-drawer-title" className="s-drawer-title">
              {t("wishlist.title")}
            </h2>
            <p className="s-drawer-sub">{t("wishlist.count", { count: formatNumber(items.length, lang) })}</p>
          </div>
        </div>
        <button
          type="button"
          className="s-icon-btn s-drawer-close"
          onClick={closeWishlist}
          aria-label={t("common.close")}
        >
          <X size={19} aria-hidden="true" />
        </button>
      </header>

      {items.length === 0 ? (
        <div className="s-drawer-empty">
          <span className="s-empty-icon" aria-hidden="true">
            <Heart size={30} strokeWidth={1.6} />
          </span>
          <h3>{t("wishlist.emptyTitle")}</h3>
          <p>{t("wishlist.emptyText")}</p>
          <button type="button" className="s-btn s-btn--primary" onClick={goToProducts}>
            {t("wishlist.emptyCta")}
          </button>
        </div>
      ) : (
        <div className="s-drawer-body">
          <ul className="s-wish-list">
            {items.map((product) => {
              const category = getCategory(product.category);
              return (
                <li key={product.id} className="s-wish-item">
                  <Link
                    href={`/products/${encodeURIComponent(product.id)}`}
                    className="s-wish-thumb-btn"
                    onClick={closeWishlist}
                    aria-label={t("product.quickView", { name: pick(product.name, lang) })}
                  >
                    <ProductVisual product={product} size="sm" />
                  </Link>
                  <div className="s-wish-info">
                    <Link
                      href={`/products/${encodeURIComponent(product.id)}`}
                      className="s-cart-item-title"
                      onClick={closeWishlist}
                    >
                      {pick(product.name, lang)}
                    </Link>
                    <p className="s-cart-item-meta">{category ? pick(category.shortLabel, lang) : product.category}</p>
                    <p className="s-wish-price">{formatPrice(product.price)}</p>
                  </div>
                  <div className="s-wish-actions">
                    <button
                      type="button"
                      className="s-btn s-btn--soft s-btn--sm"
                      onClick={() => moveWishlistToCart(product.id)}
                    >
                      <ShoppingCart size={15} aria-hidden="true" />
                      {t("wishlist.moveToCart")}
                    </button>
                    <button
                      type="button"
                      className="s-icon-btn s-icon-btn--sm s-wish-remove"
                      onClick={() => removeFromWishlist(product.id)}
                      aria-label={`${t("wishlist.removeLabel")}: ${pick(product.name, lang)}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Dialog>
  );
}
