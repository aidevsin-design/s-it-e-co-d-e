"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Icon } from "@/lib/icons";
import type { NavItem, NavLink } from "@/lib/types";
import { cn, pick } from "@/lib/utils";

type Props = {
  items: NavItem[];
  lang: "fa" | "en";
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  pathname: string;
};

export function DesktopNav({ items, lang, activeId, setActiveId, pathname }: Props) {
  const visible = items.filter((item) => item.visible);

  return (
    <nav className="s-desktop-nav" aria-label={lang === "fa" ? "منوی اصلی" : "Main navigation"}>
      <ul className="s-nav-list">
        {visible.map((item) => {
          const isOpen = activeId === item.id;
          const hasPanel = item.type === "mega" || item.type === "dropdown";
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href) && item.href !== "#";
          return (
            <li
              key={item.id}
              className={cn("s-nav-item", hasPanel && "has-panel", isOpen && "is-open")}
              onMouseEnter={() => {
                if (hasPanel) setActiveId(item.id);
              }}
              onMouseLeave={() => {
                if (hasPanel) setActiveId(null);
              }}
            >
              {hasPanel ? (
                <>
                  <button
                    type="button"
                    className={cn("s-nav-link", isOpen && "is-open", isActive && "is-active")}
                    aria-haspopup="true"
                    aria-expanded={isOpen}
                    onClick={() => setActiveId(isOpen ? null : item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setActiveId(null);
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setActiveId(item.id);
                      }
                    }}
                  >
                    <span>{pick(item.label, lang)}</span>
                    {item.badge && (
                      <span className={cn("s-nav-link-badge", `tone-${item.badge.tone}`)}>
                        {pick(item.badge.text, lang)}
                      </span>
                    )}
                    <ChevronDown size={15} className="s-nav-caret" aria-hidden="true" />
                  </button>
                  {item.type === "mega" ? (
                    <MegaPanel item={item} lang={lang} onNavigate={() => setActiveId(null)} />
                  ) : (
                    <DropdownPanel item={item} lang={lang} onNavigate={() => setActiveId(null)} />
                  )}
                </>
              ) : (
                <Link
                  className={cn("s-nav-link", isActive && "is-active")}
                  href={item.href || "#"}
                  onClick={() => setActiveId(null)}
                >
                  <span>{pick(item.label, lang)}</span>
                  {item.badge && (
                    <span className={cn("s-nav-link-badge", `tone-${item.badge.tone}`)}>
                      {pick(item.badge.text, lang)}
                    </span>
                  )}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function MegaPanel({ item, lang, onNavigate }: { item: NavItem; lang: "fa" | "en"; onNavigate: () => void }) {
  const cols = item.columns.filter((c) => c.visible);
  const footer = (item.footerLinks ?? []).filter((l) => l.visible);
  const promo = item.promo?.enabled ? item.promo : null;
  const colClass = cols.length <= 1 ? "cols-1" : cols.length === 2 ? "cols-2" : cols.length === 3 ? "cols-3" : cols.length === 4 ? "cols-4" : "";

  return (
    <div className="s-mega" role="menu">
      <div className={cn("s-mega-inner", !promo && "no-promo")} style={!promo ? { gridTemplateColumns: "minmax(0,1fr)" } : undefined}>
        <div>
          <div className={cn("s-mega-cols", colClass)}>
            {cols.map((col) => (
              <div className="s-mega-col" key={col.id}>
                <div className="s-mega-col-title">
                  {col.icon && (
                    <span className="s-mega-col-icon" aria-hidden="true">
                      <Icon name={col.icon} size={16} />
                    </span>
                  )}
                  <span>{pick(col.title, lang)}</span>
                </div>
                <ul className="s-mega-links">
                  {col.links.filter((l) => l.visible).map((link) => (
                    <li key={link.id}>
                      <MegaLink link={link} lang={lang} onNavigate={onNavigate} />
                      {link.children && link.children.filter((c) => c.visible).length > 0 && (
                        <div className="s-mega-sublinks">
                          {link.children.filter((c) => c.visible).map((child) => (
                            <Link key={child.id} className="s-mega-sublink" href={child.href || "#"} onClick={onNavigate} role="menuitem">
                              {pick(child.label, lang)}
                            </Link>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {footer.length > 0 && (
            <div className="s-mega-footer">
              {footer.map((link, i) => (
                <span key={link.id} style={{ display: "contents" }}>
                  {i > 0 && <span className="s-mega-footer-sep" aria-hidden="true" />}
                  <Link className="s-mega-footer-link" href={link.href || "#"} onClick={onNavigate} role="menuitem">
                    {link.icon && <Icon name={link.icon} size={15} />}
                    <span>{pick(link.label, lang)}</span>
                  </Link>
                </span>
              ))}
            </div>
          )}
        </div>

        {promo && (
          <aside className={cn("s-mega-promo", `tone-${promo.tone || "ink"}`)}>
            {promo.eyebrow && (
              <span className="s-mega-promo-eyebrow">
                <Icon name={promo.icon || "Sparkles"} size={14} />
                {pick(promo.eyebrow, lang)}
              </span>
            )}
            <h3 className="s-mega-promo-title">{pick(promo.title, lang)}</h3>
            {promo.description && <p className="s-mega-promo-desc">{pick(promo.description, lang)}</p>}
            <Link className="s-mega-promo-link" href={promo.href || "#"} onClick={onNavigate}>
              <span>{pick(promo.ctaLabel, lang)}</span>
              <Icon name="ChevronLeft" size={16} className="s-flip-rtl" />
            </Link>
          </aside>
        )}
      </div>
    </div>
  );
}

function MegaLink({ link, lang, onNavigate }: { link: NavLink; lang: "fa" | "en"; onNavigate: () => void }) {
  return (
    <Link className="s-mega-link" href={link.href || "#"} onClick={onNavigate} role="menuitem">
      {link.icon && <Icon name={link.icon} size={17} className="s-mega-link-icon" />}
      <span className="s-mega-link-copy">
        <span className="s-mega-link-label">
          {pick(link.label, lang)}
          {link.badge && <span className={cn("s-nav-link-badge", `tone-${link.badge.tone}`)}>{pick(link.badge.text, lang)}</span>}
        </span>
        {link.description && <span className="s-mega-link-desc">{pick(link.description, lang)}</span>}
      </span>
    </Link>
  );
}

function DropdownPanel({ item, lang, onNavigate }: { item: NavItem; lang: "fa" | "en"; onNavigate: () => void }) {
  const links = (item.columns[0]?.links ?? []).filter((l) => l.visible);
  return (
    <div className="s-dropdown" role="menu">
      {links.map((link) => (
        <Link key={link.id} className="s-dropdown-link" href={link.href || "#"} onClick={onNavigate} role="menuitem">
          {link.icon && <Icon name={link.icon} size={17} className="s-mega-link-icon" />}
          <span className="s-mega-link-copy">
            <span className="s-mega-link-label">
              {pick(link.label, lang)}
              {link.badge && <span className={cn("s-nav-link-badge", `tone-${link.badge.tone}`)}>{pick(link.badge.text, lang)}</span>}
            </span>
            {link.description && <span className="s-mega-link-desc">{pick(link.description, lang)}</span>}
          </span>
        </Link>
      ))}
    </div>
  );
}
