"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, LogOut, Moon, Sun, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/lib/icons";
import { cn, pick } from "@/lib/utils";
import type { NavItem } from "@/lib/types";

export function MobileMenu() {
  const {
    config,
    lang,
    t,
    user,
    theme,
    font,
    fonts,
    setLang,
    setFont,
    toggleTheme,
    setCurrency,
    currency,
    currencies,
    closeMobileMenu,
    openAuth,
    openLogout,
  } = useStore();
  const [openItem, setOpenItem] = useState<string | null>(null);

  const navItems = config.nav.items.filter((i) => i.visible);
  const topLinks = config.topBar.links.filter((l) => l.visible);

  return (
    <Dialog
      onClose={closeMobileMenu}
      variant="drawer-start"
      labelledBy="mobile-menu-title"
      className="s-mobile-drawer"
      overlayClassName="s-mobile-drawer-layer"
    >
      <div className="s-mobile-head">
        <div className="s-mobile-head-brand">
          <span className="s-logo-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 7 4.5 12 8 17" />
              <path d="m16 7 3.5 5-3.5 5" />
              <path d="m13 6-2 12" />
            </svg>
          </span>
          <div>
            <strong id="mobile-menu-title" style={{ display: "block", fontSize: "1.1rem", fontWeight: 900, color: "var(--s-ink)" }}>
              {pick(config.general.brandName, lang)}
            </strong>
            <span style={{ fontSize: "0.72rem", color: "var(--s-muted)" }}>{t("mobile.menuSubtitle")}</span>
          </div>
        </div>
        <button type="button" className="s-icon-btn" onClick={closeMobileMenu} aria-label={t("header.closeMenu")}>
          <X size={20} />
        </button>
      </div>

      <div className="s-mobile-body">
        {/* Nav */}
        <div className="s-mobile-section" style={{ paddingTop: 4 }}>
          <span className="s-mobile-section-title">{t("header.nav")}</span>
          <ul className="s-mobile-nav">
            {navItems.map((item) => (
              <MobileNavItem
                key={item.id}
                item={item}
                lang={lang}
                expanded={openItem === item.id}
                onToggle={() => setOpenItem((v) => (v === item.id ? null : item.id))}
                onNavigate={closeMobileMenu}
              />
            ))}
          </ul>
        </div>

        {/* Quick actions / topbar links */}
        {topLinks.length > 0 && (
          <div className="s-mobile-section">
            <span className="s-mobile-section-title">{t("mobile.quickLinks")}</span>
            <div className="s-mobile-quick-actions">
              {topLinks.map((link) => (
                <Link key={link.id} href={link.href || "#"} className="s-mobile-quick-action" onClick={closeMobileMenu}>
                  <Icon name={link.icon} size={16} />
                  <span>{pick(link.label, lang)}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Account */}
        <div className="s-mobile-section">
          <span className="s-mobile-section-title">{t("mobile.account")}</span>
          {user ? (
            <div className="s-mobile-account-card">
              <div className="s-mobile-account-head">
                <span className={cn("s-avatar s-avatar--lg", user.avatarTone === "amber" && "tone-amber", user.avatarTone === "ink" && "tone-slate", user.level === "vip" && "tone-vip")} aria-hidden="true">
                  {pick(user.initials, lang)}
                </span>
                <div style={{ minWidth: 0 }}>
                  <span className="s-mobile-account-name">{pick(user.name, lang)}</span>
                  <span className="s-mobile-account-email">{user.email || user.phone}</span>
                </div>
              </div>
              <div className="s-mobile-account-actions">
                <Link href={user.roles.includes("admin") ? "/admin" : "/products"} className="s-btn s-btn--soft s-btn--sm" onClick={closeMobileMenu}>
                  {t(user.roles.includes("admin") ? "footer.linkAdmin" : "mobile.viewStore")}
                </Link>
                <Link href="/orders" className="s-btn s-btn--ghost s-btn--sm" onClick={closeMobileMenu}>
                  {t("orders.title")}
                </Link>
                <button
                  type="button"
                  className="s-btn s-btn--ghost s-btn--sm"
                  onClick={() => {
                    closeMobileMenu();
                    openLogout();
                  }}
                >
                  <LogOut size={15} aria-hidden="true" />
                  {t("profile.logout")}
                </button>
              </div>
            </div>
          ) : (
            <div className="s-mobile-account-card">
              <p style={{ margin: "0 0 6px", fontWeight: 800, color: "var(--s-ink)" }}>{t("mobile.guestTitle")}</p>
              <p style={{ margin: "0 0 16px", fontSize: "0.82rem", lineHeight: 1.9, color: "var(--s-muted)" }}>{t("mobile.guestText")}</p>
              <div className="s-mobile-account-actions">
                <button type="button" className="s-btn s-btn--primary s-btn--sm" onClick={() => { closeMobileMenu(); openAuth("login"); }}>
                  {pick(config.auth.loginLabel, lang)}
                </button>
                <button type="button" className="s-btn s-btn--ghost s-btn--sm" onClick={() => { closeMobileMenu(); openAuth("signup"); }}>
                  {pick(config.auth.signupLabel, lang)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Preferences */}
        <div className="s-mobile-section">
          <span className="s-mobile-section-title">{t("mobile.preferences")}</span>

          {config.elements.languageSwitcher && (
            <div className="s-mobile-pref-row">
              <span className="s-mobile-pref-label">{t("header.language")}</span>
              <div className="s-segmented">
                <button type="button" className={cn("s-segmented-btn", lang === "fa" && "is-active")} onClick={() => setLang("fa")}>فارسی</button>
                <button type="button" className={cn("s-segmented-btn", lang === "en" && "is-active")} onClick={() => setLang("en")}>English</button>
              </div>
            </div>
          )}

          {config.elements.themeToggle && (
            <div className="s-mobile-pref-row">
              <span className="s-mobile-pref-label">{t("mobile.theme")}</span>
              <button type="button" className="s-btn s-btn--ghost s-btn--sm" onClick={toggleTheme}>
                {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                <span>{theme === "dark" ? t("header.day") : t("header.night")}</span>
              </button>
            </div>
          )}

          <div className="s-mobile-pref-row">
            <span className="s-mobile-pref-label">{t("mobile.font")}</span>
            <select
              className="s-select"
              value={font.id}
              onChange={(e) => setFont(e.target.value)}
              aria-label={t("header.font")}
              style={{ fontFamily: font.family || undefined }}
            >
              {fonts.map((item) => (
                <option key={item.id} value={item.id}>
                  {lang === "fa" ? item.label : item.labelEn}
                </option>
              ))}
            </select>
          </div>

          <Link href="/typography" className="s-btn s-btn--ghost s-btn--sm" onClick={closeMobileMenu}>
            {t("footer.linkFonts")}
          </Link>

          {config.elements.currencySwitcher && currencies.length > 1 && (
            <div className="s-mobile-pref-row">
              <span className="s-mobile-pref-label">{t("header.currency")}</span>
              <select className="s-select" value={currency.code} onChange={(e) => setCurrency(e.target.value)} aria-label={t("header.currency")}>
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>{pick(c.label, lang)}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Contact */}
        {(config.topBar.phone.visible || config.topBar.email.visible) && (
          <div className="s-mobile-section">
            <span className="s-mobile-section-title">{t("mobile.contact")}</span>
            <div className="s-mobile-contact">
              {config.topBar.phone.visible && (
                <div className="s-mobile-contact-row">
                  <Icon name={config.topBar.phone.icon} size={17} />
                  <a href={config.topBar.phone.href} dir="ltr" style={{ unicodeBidi: "isolate" }}>{config.topBar.phone.value}</a>
                </div>
              )}
              {config.topBar.email.visible && (
                <div className="s-mobile-contact-row">
                  <Icon name={config.topBar.email.icon} size={17} />
                  <a href={config.topBar.email.href} dir="ltr" style={{ unicodeBidi: "isolate" }}>{config.topBar.email.value}</a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function MobileNavItem({
  item,
  lang,
  expanded,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  lang: "fa" | "en";
  expanded: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const hasPanel = item.type === "mega" || item.type === "dropdown";
  const columns = item.columns.filter((c) => c.visible);
  const flatLinks = item.type === "dropdown" ? (columns[0]?.links ?? []).filter((l) => l.visible) : [];

  if (!hasPanel) {
    return (
      <li>
        <Link className="s-mobile-nav-link" href={item.href || "#"} onClick={onNavigate}>
          <span>{pick(item.label, lang)}</span>
        </Link>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        className={cn("s-mobile-nav-toggle", expanded && "is-open")}
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span>{pick(item.label, lang)}</span>
        <ChevronDown size={17} className="s-nav-caret" aria-hidden="true" />
      </button>
      {expanded && (
        <div className="s-mobile-subnav">
          {item.type === "dropdown" ? (
            flatLinks.map((link) => (
              <Link key={link.id} className="s-mobile-subnav-link" href={link.href || "#"} onClick={onNavigate}>
                {link.icon && <Icon name={link.icon} size={15} />}
                <span>{pick(link.label, lang)}</span>
              </Link>
            ))
          ) : (
            columns.map((col) => (
              <div className="s-mobile-subnav-group" key={col.id}>
                <div className="s-mobile-subnav-title">
                  {col.icon && <Icon name={col.icon} size={14} />}
                  <span>{pick(col.title, lang)}</span>
                </div>
                {col.links.filter((l) => l.visible).map((link) => (
                  <div key={link.id}>
                    <Link className="s-mobile-subnav-link" href={link.href || "#"} onClick={onNavigate}>
                      {link.icon && <Icon name={link.icon} size={15} />}
                      <span>{pick(link.label, lang)}</span>
                    </Link>
                    {link.children?.filter((c) => c.visible).map((child) => (
                      <Link key={child.id} className="s-mobile-subnav-link is-deep" href={child.href || "#"} onClick={onNavigate}>
                        <span>{pick(child.label, lang)}</span>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            ))
          )}
          <Link className="s-mobile-subnav-link" href={item.href || "#"} onClick={onNavigate} style={{ fontWeight: 800, color: "var(--s-brand-strong)" }}>
            <span>{lang === "fa" ? `همه ${pick(item.label, lang)}` : `All ${pick(item.label, lang)}`}</span>
          </Link>
        </div>
      )}
    </li>
  );
}
