"use client";

import Link from "next/link";
import { Icon } from "@/lib/icons";
import type { TopBarConfig } from "@/lib/types";
import { cn, pick } from "@/lib/utils";

export function TopBar({ config, lang }: { config: TopBarConfig; lang: "fa" | "en" }) {
  const visibleLinks = config.links.filter((l) => l.visible);

  return (
    <div className={cn("s-topbar", config.hideOnMobile && "s-topbar--hide-mobile")}>
      <div className="s-container s-topbar-inner">
        <div className="s-topbar-start">
          {config.phone.visible && config.phone.value && (
            <a className="s-topbar-item" href={config.phone.href || `tel:${config.phone.value}`}>
              <Icon name={config.phone.icon} size={14} />
              <span className="s-mono" dir="ltr" style={{ unicodeBidi: "isolate" }}>{config.phone.value}</span>
            </a>
          )}

          {config.phone.visible && config.email.visible && <span className="s-topbar-divider s-topbar-hide-tablet" aria-hidden="true" />}

          {config.email.visible && config.email.value && (
            <a className="s-topbar-item s-topbar-hide-tablet" href={config.email.href || `mailto:${config.email.value}`}>
              <Icon name={config.email.icon} size={14} />
              <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{config.email.value}</span>
            </a>
          )}

          {config.note.visible && pick(config.note.text, lang) && (
            <>
              <span className="s-topbar-divider s-topbar-hide-tablet" aria-hidden="true" />
              <span className="s-topbar-item s-topbar-hide-tablet">
                <Icon name={config.note.icon} size={14} />
                <span>{pick(config.note.text, lang)}</span>
              </span>
            </>
          )}
        </div>

        <nav className="s-topbar-end" aria-label={lang === "fa" ? "لینک‌های سریع" : "Quick links"}>
          {visibleLinks.map((link) => {
            const external = /^https?:\/\//i.test(link.href);
            const content = (
              <>
                <Icon name={link.icon} size={14} />
                <span>{pick(link.label, lang)}</span>
                {link.badge && <span className="s-topbar-link-badge">{pick(link.badge.text, lang)}</span>}
              </>
            );
            return external ? (
              <a key={link.id} className="s-topbar-link" href={link.href} target="_blank" rel="noopener noreferrer">
                {content}
              </a>
            ) : (
              <Link key={link.id} className="s-topbar-link" href={link.href || "#"}>
                {content}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
