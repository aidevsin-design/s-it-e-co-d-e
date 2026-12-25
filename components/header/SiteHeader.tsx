"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Icon } from "@/lib/icons";
import { cn, pick } from "@/lib/utils";
import { TopBar } from "./TopBar";
import { DesktopNav } from "./DesktopNav";
import { SearchOverlay } from "./SearchOverlay";
import { NotificationsPanel } from "./NotificationsPanel";
import { ProfileMenu } from "./ProfileMenu";
import { MobileMenu } from "./MobileMenu";

export function SiteHeader() {
  const {
    config,
    lang,
    t,
    user,
    cartCount,
    wishlist,
    unreadCount,
    openAuth,
    openCart,
    openWishlist,
    toggleNotifications,
    notificationsOpen,
    closeNotifications,
    openMobileMenu,
    mobileMenuOpen,
    closeMobileMenu,
    openMobileSearch,
    mobileSearchOpen,
    closeMobileSearch,
    theme,
    toggleTheme,
    setLang,
  } = useStore();

  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  const { elements, behavior, general } = config;
  const showTopBar = config.topBar.visible && config.topBar.links.length + (config.topBar.phone.visible ? 1 : 0) >= 0;

  useEffect(() => {
    if (!behavior.sticky) return;
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [behavior.sticky]);

  // Close transient menus on route change.
  // در تیک بعدی انجام می‌شود تا setState همگام داخل effect رخ ندهد.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveNav(null);
      setProfileOpen(false);
      closeNotifications();
      closeMobileMenu();
      closeMobileSearch();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, closeNotifications, closeMobileMenu, closeMobileSearch]);

  // Close profile/mega on outside click.
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!headerRef.current?.contains(target)) {
        setActiveNav(null);
        setProfileOpen(false);
        // notifications panel handles itself but safe to close
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveNav(null);
        setProfileOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const homeHref = general.homeHref || "/";
  const brandName = pick(general.brandName, lang);
  const tagline = pick(general.brandTagline, lang);

  const compact = scrolled && behavior.compactOnScroll;

  return (
    <>
      <a className="s-skip-link" href="#main-content">
        {t("header.skip")}
      </a>

      {showTopBar && <TopBar config={config.topBar} lang={lang} />}

      <header
        ref={headerRef}
        className={cn(
          "s-header",
          behavior.sticky && "is-sticky",
          scrolled && "is-scrolled",
          compact && "is-compact",
        )}
      >
        <div className="s-container">
          <div className="s-mainbar">
            {/* Mobile hamburger */}
            <button
              type="button"
              className="s-hamburger"
              aria-label={t("header.openMenu")}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              onClick={openMobileMenu}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            {/* Brand */}
            <Link href={homeHref} className="s-brand" aria-label={brandName}>
              <span className="s-logo-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 7 4.5 12 8 17" />
                  <path d="m16 7 3.5 5-3.5 5" />
                  <path d="m13 6-2 12" />
                </svg>
              </span>
              <span className="s-logo-wordmark">
                <span className="s-logo-name">{brandName}</span>
                <span className="s-logo-tagline">{tagline}</span>
              </span>
            </Link>

            {/* Desktop nav */}
            <DesktopNav
              items={config.nav.items}
              lang={lang}
              activeId={activeNav}
              setActiveId={setActiveNav}
              pathname={pathname}
            />

            {/* Search */}
            {elements.search && (
              <div className="s-header-search">
                <button
                  type="button"
                  className="s-search-trigger"
                  onClick={openMobileSearch}
                  aria-label={t("header.search")}
                  aria-haspopup="dialog"
                >
                  <span className="s-search-trigger-icon" aria-hidden="true">
                    <Search size={17} />
                  </span>
                  <span className="s-search-trigger-text">{pick(config.search.placeholder, lang)}</span>
                  <span className="s-search-trigger-kbd" aria-hidden="true">
                    <span className="s-kbd">Ctrl</span>
                    <span className="s-kbd">K</span>
                  </span>
                </button>
              </div>
            )}

            {/* Actions */}
            <div className="s-header-actions">
              {elements.languageSwitcher && (
                <button
                  type="button"
                  className="s-action-btn s-desktop-only"
                  onClick={() => setLang(lang === "fa" ? "en" : "fa")}
                  aria-label={t("header.language")}
                  title={lang === "fa" ? "English" : "فارسی"}
                >
                  <Icon name="Globe" size={19} />
                  <span className="s-action-btn-label">{lang === "fa" ? "EN" : "فا"}</span>
                </button>
              )}

              {elements.themeToggle && (
                <button
                  type="button"
                  className="s-action-btn s-desktop-only"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? t("header.themeToLight") : t("header.themeToDark")}
                  title={theme === "dark" ? t("header.themeToLight") : t("header.themeToDark")}
                >
                  <Icon name={theme === "dark" ? "Sun" : "Moon"} size={19} />
                </button>
              )}

              {elements.wishlist && (
                <button
                  type="button"
                  className="s-action-btn"
                  onClick={openWishlist}
                  aria-label={t("header.wishlist")}
                  title={t("header.wishlist")}
                >
                  <Heart size={20} />
                  {wishlist.length > 0 && <span className="s-count-badge">{wishlist.length > 9 ? "9+" : wishlist.length}</span>}
                </button>
              )}

              {elements.notifications && user && (
                <div className="s-notif-wrap">
                  <button
                    type="button"
                    className={cn("s-action-btn", notificationsOpen && "is-active")}
                    onClick={() => {
                      setProfileOpen(false);
                      setActiveNav(null);
                      toggleNotifications();
                    }}
                    aria-label={t("header.notifications")}
                    aria-haspopup="dialog"
                    aria-expanded={notificationsOpen}
                  >
                    <Bell size={20} />
                    {unreadCount > 0 && <span className="s-count-badge s-count-badge--brand">{unreadCount > 9 ? "9+" : unreadCount}</span>}
                  </button>
                  <NotificationsPanel open={notificationsOpen} />
                </div>
              )}

              {elements.cart && (
                <button
                  type="button"
                  className="s-action-btn"
                  onClick={() => {
                    setProfileOpen(false);
                    closeNotifications();
                    openCart();
                  }}
                  aria-label={t("header.cart")}
                  title={t("header.cart")}
                >
                  <ShoppingCart size={20} />
                  {cartCount > 0 && <span className="s-count-badge">{cartCount > 9 ? "9+" : cartCount}</span>}
                </button>
              )}

              {/* Auth / profile */}
              {user ? (
                elements.profileMenu && (
                  <div className="s-profile-wrap">
                    <button
                      type="button"
                      className={cn("s-profile-trigger", profileOpen && "is-open")}
                      aria-haspopup="menu"
                      aria-expanded={profileOpen}
                      aria-label={t("profile.menuLabel")}
                      onClick={() => {
                        closeNotifications();
                        setActiveNav(null);
                        setProfileOpen((v) => !v);
                      }}
                    >
                      <span className={cn("s-avatar", user.avatarTone === "amber" && "tone-amber", user.avatarTone === "ink" && "tone-slate", user.level === "vip" && "tone-vip")} aria-hidden="true">
                        {pick(user.initials, lang)}
                      </span>
                      <span className="s-profile-trigger-copy">
                        <span className="s-profile-trigger-name">{pick(user.name, lang)}</span>
                        <span className="s-profile-trigger-meta">
                          {user.level === "vip" ? t("profile.level.vip") : user.level === "pro" ? t("profile.level.pro") : t("profile.level.basic")}
                        </span>
                      </span>
                      <ChevronDown size={16} className="s-profile-chevron" aria-hidden="true" />
                    </button>
                    <ProfileMenu open={profileOpen} onClose={() => setProfileOpen(false)} />
                  </div>
                )
              ) : (
                elements.authButtons && (
                  <div className="s-auth-actions">
                    <button type="button" className="s-login-btn" onClick={() => openAuth("login")}>
                      <Icon name={config.auth.loginIcon} size={18} />
                      <span className="btn-text">{pick(config.auth.loginLabel, lang)}</span>
                    </button>
                    <button type="button" className="s-signup-btn" onClick={() => openAuth("signup")}>
                      <span>{pick(config.auth.signupLabel, lang)}</span>
                    </button>
                  </div>
                )
              )}

              {config.nav.cta.enabled && (user || !elements.authButtons) && (
                <Link href={config.nav.cta.href || "#"} className="s-signup-btn s-desktop-only" style={{ marginInlineStart: 8 }}>
                  {pick(config.nav.cta.label, lang)}
                </Link>
              )}

              {/* Mobile user icon when logged out (auth hidden on mobile by css) */}
              {!user && elements.authButtons && (
                <button
                  type="button"
                  className="s-action-btn s-mobile-only"
                  onClick={() => openAuth("login")}
                  aria-label={t("header.account")}
                >
                  <User size={20} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Global search overlay */}
      {mobileSearchOpen && <SearchOverlay />}

      {/* Mobile menu */}
      {mobileMenuOpen && <MobileMenu />}
    </>
  );
}
