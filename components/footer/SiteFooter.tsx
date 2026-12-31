"use client";

import Link from "next/link";
import { Send } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Icon } from "@/lib/icons";
import { pick } from "@/lib/utils";

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9v9" /><path d="M6 6v.01" /><path d="M10 18v-5.5a2.5 2.5 0 1 1 5 0V18" /><path d="M10 9v9" />
      <rect x="3" y="3" width="18" height="18" rx="3" />
    </svg>
  );
}

export function SiteFooter() {
  const { config, lang, t } = useStore();
  const brand = pick(config.general.brandName, lang);
  const tagline = pick(config.general.brandTagline, lang);

  return (
    <footer className="s-footer">
      <div className="s-container">
        <div className="s-footer-grid">
          <div className="s-footer-brand">
            <Link href={config.general.homeHref || "/"} className="s-brand" aria-label={brand} style={{ color: "#f0f6f4" }}>
              <span className="s-logo-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 7 4.5 12 8 17" />
                  <path d="m16 7 3.5 5-3.5 5" />
                  <path d="m13 6-2 12" />
                </svg>
              </span>
              <span className="s-logo-wordmark">
                <span className="s-logo-name" style={{ color: "#f0f6f4" }}>{brand}</span>
                <span className="s-logo-tagline" style={{ color: "#9fb0a9" }}>{tagline}</span>
              </span>
            </Link>
            <p>{t("footer.about")}</p>
            <div className="s-footer-socials" style={{ marginTop: 22 }}>
              <a className="s-footer-social" href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noopener noreferrer"><InstagramIcon /></a>
              <a className="s-footer-social" href="https://t.me" aria-label="Telegram" target="_blank" rel="noopener noreferrer"><Send size={18} /></a>
              <a className="s-footer-social" href="https://linkedin.com" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer"><LinkedinIcon /></a>
            </div>
          </div>

          <div>
            <span className="s-footer-col-title">{t("footer.explore")}</span>
            <ul className="s-footer-links">
              <li><Link href="/products">{t("footer.linkAll")}</Link></li>
              <li><Link href="/categories/bots">{t("footer.linkBots")}</Link></li>
              <li><Link href="/categories/wordpress">{t("footer.linkWp")}</Link></li>
              <li><Link href="/products?q=ai">{t("footer.linkAi")}</Link></li>
              <li><Link href="/categories/automation">{t("footer.linkAutomation")}</Link></li>
              <li><Link href="/typography">{t("footer.linkFonts")}</Link></li>
              <li><Link href="/ai">{t("footer.linkAssistant")}</Link></li>
            </ul>
          </div>

          <div>
            <span className="s-footer-col-title">{t("footer.support")}</span>
            <ul className="s-footer-links">
              <li><Link href="/faq">{t("footer.linkFaq")}</Link></li>
              <li><Link href="/support">{t("footer.linkSupport")}</Link></li>
              <li><Link href="/order-tracking">{t("footer.linkTracking")}</Link></li>
              <li><Link href="/docs">{t("footer.linkDocs")}</Link></li>
              <li><Link href="/sellers">{t("footer.linkSellers")}</Link></li>
              <li><Link href="/login">{t("footer.linkLogin")}</Link></li>
              <li><Link href="/login?mode=signup">{t("footer.createAccount")}</Link></li>
              <li><Link href="/orders">{t("footer.linkOrders")}</Link></li>
              <li><Link href="/admin">{t("footer.linkAdmin")}</Link></li>
            </ul>
          </div>

          <div>
            <span className="s-footer-col-title">{t("footer.contact")}</span>
            <ul className="s-footer-contact">
              {config.topBar.phone.visible && (
                <li>
                  <Icon name={config.topBar.phone.icon} size={16} />
                  <a href={config.topBar.phone.href} dir="ltr" style={{ unicodeBidi: "isolate" }}>{config.topBar.phone.value}</a>
                </li>
              )}
              {config.topBar.email.visible && (
                <li>
                  <Icon name={config.topBar.email.icon} size={16} />
                  <a href={config.topBar.email.href} dir="ltr" style={{ unicodeBidi: "isolate" }}>{config.topBar.email.value}</a>
                </li>
              )}
              <li>
                <Icon name="Clock" size={16} />
                <span>{pick(config.topBar.note.text, lang)}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="s-footer-bottom">
          <span>{t("footer.rights")}</span>
          <div className="s-footer-socials">
            <span style={{ fontSize: "0.78rem", color: "#8a9b95" }}>{t("footer.trust1")} · {t("footer.trust2")} · {t("footer.trust3")}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
