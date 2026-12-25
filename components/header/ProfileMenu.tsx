"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { LogOut, Settings, Shield } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Icon } from "@/lib/icons";
import { cn, pick } from "@/lib/utils";
import type { ProfileItem } from "@/lib/types";

export function ProfileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    user,
    lang,
    t,
    config,
    cartCount,
    wishlist,
    unreadCount,
    openLogout,
    formatPrice,
    openWishlist,
    openCart,
    toggleNotifications,
  } = useStore();
  if (!user) return null;

  /** لینک‌های داخلی هدر (#wishlist/#cart/#notifications) به‌جای ناوبری، کشوی مربوطه را باز می‌کنند. */
  function handleItemClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    const action =
      href === "#wishlist" ? openWishlist : href === "#cart" ? openCart : href === "#notifications" ? toggleNotifications : null;
    if (action) {
      event.preventDefault();
      onClose();
      action();
      return;
    }
    onClose();
  }

  const profile = config.profile;
  const groups = profile.groups.filter((g) => g.visible);

  const canSeeItem = (item: ProfileItem) => {
    if (!item.visible) return false;
    if (!item.roles || item.roles.length === 0) return true;
    return item.roles.some((r) => user.roles.includes(r));
  };

  const resolveBadge = (item: ProfileItem): { text: string; tone: string } | null => {
    const b = item.badge;
    if (!b || b.type === "none") return null;
    if (b.type === "cart") return cartCount > 0 ? { text: String(cartCount), tone: "is-brand" } : null;
    if (b.type === "wishlist") return wishlist.length > 0 ? { text: String(wishlist.length), tone: "" } : null;
    if (b.type === "notifications") return unreadCount > 0 ? { text: String(unreadCount), tone: "is-brand" } : null;
    if (b.type === "text") {
      const txt = pick(b.text, lang);
      return txt ? { text: txt, tone: b.tone === "accent" ? "is-accent" : b.tone === "brand" ? "is-brand" : "" } : null;
    }
    return null;
  };

  const levelLabel =
    user.level === "vip" ? t("profile.level.vip") : user.level === "pro" ? t("profile.level.pro") : t("profile.level.basic");

  return (
    <div className={cn("s-profile-menu", open && "is-open")} role="menu" aria-label={t("profile.menuLabel")}>
      {profile.showAccountHeader && (
        <div className="s-profile-head">
          <span className={cn("s-avatar s-avatar--lg", user.avatarTone === "amber" && "tone-amber", user.avatarTone === "ink" && "tone-slate", user.level === "vip" && "tone-vip")} aria-hidden="true">
            {pick(user.initials, lang)}
          </span>
          <div className="s-profile-head-info">
            <span className="s-profile-head-name">{pick(user.name, lang)}</span>
            <span className="s-profile-head-email">{user.email || user.phone}</span>
            {profile.showLevelBadge && (
              <span className={cn("s-profile-level", user.level === "vip" && "is-vip")}>
                {user.level === "vip" ? <Shield size={12} /> : <Settings size={12} />}
                {levelLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {profile.showWalletSummary && (
        <div className="s-profile-stats">
          <div className="s-profile-stat">
            <span className="s-profile-stat-label">{t("profile.wallet")}</span>
            <span className="s-profile-stat-value is-brand">{formatPrice(user.wallet)}</span>
          </div>
          <div className="s-profile-stat">
            <span className="s-profile-stat-label">{user.monthlyIncome > 0 ? t("profile.income") : t("profile.points")}</span>
            <span className="s-profile-stat-value">
              {user.monthlyIncome > 0 ? formatPrice(user.monthlyIncome) : user.points.toLocaleString(lang === "fa" ? "fa-IR" : "en-US")}
            </span>
          </div>
        </div>
      )}

      {groups.map((group) => {
        const items = group.items.filter(canSeeItem);
        if (items.length === 0) return null;
        return (
          <div className="s-profile-section" key={group.id}>
            <span className="s-profile-section-title">{pick(group.title, lang)}</span>
            {items.map((item) => {
              const badge = resolveBadge(item);
              return (
                <Link
                  key={item.id}
                  className="s-profile-item"
                  href={item.href || "#"}
                  role="menuitem"
                  onClick={(event) => handleItemClick(event, item.href)}
                >
                  <span className="s-profile-item-icon" aria-hidden="true">
                    <Icon name={item.icon} size={17} />
                  </span>
                  <span className="s-profile-item-label">{pick(item.label, lang)}</span>
                  {badge && <span className={cn("s-profile-item-badge", badge.tone)}>{badge.text}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}

      {profile.logout.enabled && (
        <button
          type="button"
          className="s-profile-logout"
          role="menuitem"
          onClick={() => {
            onClose();
            openLogout();
          }}
        >
          <LogOut size={17} aria-hidden="true" />
          <span>{pick(profile.logout.label, lang)}</span>
        </button>
      )}
    </div>
  );
}
