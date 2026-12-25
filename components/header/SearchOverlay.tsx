"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/lib/icons";
import { searchProducts } from "@/lib/products";
import { pick } from "@/lib/utils";

const RECENT_KEY = "kodra:recent-searches";

function loadRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecent(items: string[]) {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(items.slice(0, 6)));
  } catch {
    /* ignore */
  }
}

export function SearchOverlay() {
  const { config, lang, t, closeMobileSearch, products, categories, formatPrice } = useStore();
  const [query, setQuery] = useState("");
  // این overlay فقط بعد از باز شدن توسط کاربر mount می‌شود، بنابراین خواندن localStorage در initializer امن است.
  const [recent, setRecent] = useState<string[]>(() => loadRecent());
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();
  const results = useMemo(
    () => (trimmed ? searchProducts(products, categories, trimmed, lang).slice(0, 6) : []),
    [trimmed, lang, products, categories],
  );
  const hasQuery = trimmed.length > 0;

  const trending = config.search.trending.slice(0, 6);
  const cats = categories.slice(0, 6);

  function remember(term: string) {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecent(next);
    saveRecent(next);
  }

  function onPick(term: string) {
    remember(term);
    closeMobileSearch();
  }

  return (
    <Dialog onClose={closeMobileSearch} labelledBy="search-overlay-title" className="s-search-overlay" initialFocusRef={inputRef}>
      <div className="s-search-overlay-head">
        <div className="s-search-input-wrap">
          <Search size={20} aria-hidden="true" />
          <input
            ref={inputRef}
            id="global-search-input"
            className="s-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={pick(config.search.placeholder, lang)}
            aria-label={t("search.dialogTitle")}
            autoComplete="off"
          />
          {query && (
            <button type="button" className="s-icon-btn s-icon-btn--sm" onClick={() => setQuery("")} aria-label={t("common.close")}>
              <X size={16} />
            </button>
          )}
        </div>
        <button type="button" className="s-icon-btn" onClick={closeMobileSearch} aria-label={t("common.close")}>
          <X size={20} />
        </button>
      </div>

      <div className="s-search-overlay-body">
        <h2 id="search-overlay-title" className="sr-only">{t("search.dialogTitle")}</h2>

        {hasQuery ? (
          <div className="s-search-section">
            <span className="s-search-section-title">{t("search.products")}</span>
            {results.length === 0 ? (
              <div className="s-search-empty">
                <p style={{ margin: 0, fontWeight: 700, color: "var(--s-ink)" }}>{t("search.noResults")}</p>
                <p style={{ margin: "8px 0 0" }}>{t("search.noResultsHint")}</p>
              </div>
            ) : (
              <ul className="s-search-suggest-list">
                {results.map((product) => (
                  <li key={product.id}>
                    <Link className="s-search-suggest-item" href={`/products/${encodeURIComponent(product.id)}`} onClick={() => onPick(pick(product.name, lang))}>
                      <span className="s-search-suggest-icon" aria-hidden="true">
                        <Icon name={product.icon} size={18} />
                      </span>
                      <span className="s-search-suggest-body">
                        <span className="s-search-suggest-name">{pick(product.name, lang)}</span>
                        <span className="s-search-suggest-meta">{pick(product.tagline, lang)}</span>
                      </span>
                      <span className="s-search-suggest-price">{formatPrice(product.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {hasQuery && (
              <Link
                href={`/products?q=${encodeURIComponent(trimmed)}`}
                className="s-search-see-all"
                onClick={closeMobileSearch}
              >
                {t("search.seeAll")}
              </Link>
            )}
          </div>
        ) : (
          <>
            {config.search.showTrending && trending.length > 0 && (
              <div className="s-search-section">
                <span className="s-search-section-title">{t("search.trending")}</span>
                <div className="s-search-chips">
                  {trending.map((item, i) => (
                    <button key={i} type="button" className="s-search-chip" onClick={() => { setQuery(pick(item, lang)); }}>
                      <Search size={14} aria-hidden="true" />
                      <span>{pick(item, lang)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {recent.length > 0 && config.search.recentEnabled && (
              <div className="s-search-section">
                <span className="s-search-section-title">{t("search.recent")}</span>
                <div className="s-search-chips">
                  {recent.map((item) => (
                    <button key={item} type="button" className="s-search-chip" onClick={() => setQuery(item)}>
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {config.search.showCategories && (
              <div className="s-search-section">
                <span className="s-search-section-title">{t("search.categories")}</span>
                <ul className="s-search-suggest-list">
                  {cats.map((cat) => (
                    <li key={cat.key}>
                      <Link className="s-search-suggest-item" href={`/products?cat=${encodeURIComponent(cat.key)}`} onClick={() => onPick(pick(cat.label, lang))}>
                        <span className="s-search-suggest-icon" aria-hidden="true">
                          <Icon name={cat.icon} size={18} />
                        </span>
                        <span className="s-search-suggest-body">
                          <span className="s-search-suggest-name">{pick(cat.label, lang)}</span>
                          <span className="s-search-suggest-meta">{pick(cat.description, lang)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
