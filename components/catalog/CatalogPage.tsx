"use client";

import Link from "next/link";
import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/components/providers/StoreContext";
import { ProductCard } from "@/components/catalog/ProductCard";
import { PRODUCT_SORTS, type CategoryInfo, type Product, type ProductSort } from "@/lib/products";
import type { CatalogQueryState } from "@/lib/catalog-query";
import type { MessageKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type CatalogPageProps = {
  products: Product[];
  categories: CategoryInfo[];
  total: number;
  page: number;
  totalPages: number;
  query: CatalogQueryState;
  lockedCategory?: CategoryInfo;
  basePath?: string;
};

function buildQuery(base: CatalogQueryState, overrides: Partial<CatalogQueryState & { page?: number }> = {}): string {
  const merged = { ...base, ...overrides };
  const params = new URLSearchParams();
  if (merged.q) params.set("q", merged.q);
  if (merged.cat) params.set("cat", merged.cat);
  if (merged.sort && merged.sort !== "featured") params.set("sort", merged.sort);
  if (merged.min) params.set("min", merged.min);
  if (merged.max) params.set("max", merged.max);
  if (overrides.page && overrides.page > 1) params.set("page", String(overrides.page));
  const string = params.toString();
  return string ? `?${string}` : "";
}

const SORT_LABEL_KEYS: Record<ProductSort, MessageKey> = {
  featured: "sort.featured",
  newest: "sort.newest",
  popular: "sort.popular",
  rating: "sort.rating",
  "price-asc": "sort.price-asc",
  "price-desc": "sort.price-desc",
};

export function CatalogPage({
  products,
  categories,
  total,
  page,
  totalPages,
  query,
  lockedCategory,
  basePath = "/products",
}: CatalogPageProps) {
  const { t, lang } = useStore();
  const router = useRouter();
  const [draft, setDraft] = useState<CatalogQueryState>(query);
  const [filtersOpen, setFiltersOpen] = useState(false);

  function navigate(next: Partial<CatalogQueryState & { page?: number }>) {
    const merged = { ...query, ...next };
    router.push(`${basePath}${buildQuery(merged)}`);
  }

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate({
      q: draft.q.trim(),
      cat: lockedCategory ? query.cat : draft.cat,
      sort: draft.sort,
      min: draft.min.trim(),
      max: draft.max.trim(),
      page: undefined,
    });
  }

  function clearFilters() {
    const reset: CatalogQueryState = { q: "", cat: "", sort: "featured", min: "", max: "" };
    setDraft(reset);
    router.push(basePath);
  }

  const activeCount = [query.q, lockedCategory ? "" : query.cat, query.min, query.max].filter(Boolean).length;
  const heading = lockedCategory ? lockedCategory.label[lang] || lockedCategory.label.fa : t("catalog.title");
  const description = lockedCategory
    ? lockedCategory.description[lang] || lockedCategory.description.fa
    : t("catalog.lead");

  return (
    <main id="main-content" className="s-main s-catalog-page">
      <div className="s-container">
        <nav className="s-breadcrumb" aria-label={t("catalog.breadcrumbProducts")}>
          <Link href="/">{t("catalog.breadcrumbHome")}</Link>
          <span aria-hidden="true">/</span>
          {lockedCategory ? (
            <>
              <Link href="/products">{t("catalog.breadcrumbProducts")}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{lockedCategory.label[lang] || lockedCategory.label.fa}</span>
            </>
          ) : (
            <span aria-current="page">{t("catalog.title")}</span>
          )}
        </nav>

        <header className="s-catalog-head">
          <div>
            <span className="s-eyebrow">{t("catalog.eyebrow")}</span>
            <h1 className="s-catalog-title">{heading}</h1>
            <p className="s-catalog-lead">{description}</p>
          </div>
          <span className="s-catalog-count">{t("catalog.results", { count: total.toLocaleString(lang === "fa" ? "fa-IR" : "en-US") })}</span>
        </header>

        {!lockedCategory && (
          <div className="s-cat-pills" aria-label={t("catalog.category")}>
            <Link href="/products" className={cn("s-cat-pill", !query.cat && "is-active")}>
              {t("catalog.allCategories")}
            </Link>
            {categories.map((category) => (
              <Link
                key={category.key}
                href={`/categories/${encodeURIComponent(category.key)}`}
                className={cn("s-cat-pill", query.cat === category.key && "is-active")}
              >
                {category.label[lang] || category.label.fa}
                <span className="s-cat-pill-count">{category.count.toLocaleString(lang === "fa" ? "fa-IR" : "en-US")}</span>
              </Link>
            ))}
          </div>
        )}

        <div className="s-catalog-toolbar">
          <form className="s-catalog-filters" onSubmit={submitFilters}>
            <div className="s-catalog-search">
              <label htmlFor="catalog-q" className="s-catalog-label">
                {t("header.search")}
              </label>
              <input
                id="catalog-q"
                type="search"
                className="s-catalog-input"
                placeholder={t("catalog.searchPlaceholder")}
                value={draft.q}
                onChange={(event) => setDraft((prev) => ({ ...prev, q: event.target.value }))}
              />
            </div>
            <button
              type="button"
              className="s-btn s-btn--ghost s-catalog-toggle"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              {t("catalog.category")}
              {activeCount > 0 && <span className="s-filter-count">{activeCount}</span>}
            </button>

            <div className={cn("s-catalog-advanced", filtersOpen && "is-open")}>
              {!lockedCategory && (
                <div className="s-catalog-field">
                  <label htmlFor="catalog-cat" className="s-catalog-label">
                    {t("catalog.category")}
                  </label>
                  <select
                    id="catalog-cat"
                    className="s-catalog-input"
                    value={draft.cat}
                    onChange={(event) => setDraft((prev) => ({ ...prev, cat: event.target.value }))}
                  >
                    <option value="">{t("catalog.allCategories")}</option>
                    {categories.map((category) => (
                      <option key={category.key} value={category.key}>
                        {category.label[lang] || category.label.fa}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="s-catalog-field">
                <label htmlFor="catalog-sort" className="s-catalog-label">
                  {t("catalog.sort")}
                </label>
                <select
                  id="catalog-sort"
                  className="s-catalog-input"
                  value={draft.sort}
                  onChange={(event) => {
                    const sort = event.target.value;
                    setDraft((prev) => ({ ...prev, sort }));
                    navigate({ sort, page: undefined });
                  }}
                >
                  {PRODUCT_SORTS.map((sort) => (
                    <option key={sort.id} value={sort.id}>
                      {t(SORT_LABEL_KEYS[sort.id])}
                    </option>
                  ))}
                </select>
              </div>
              <div className="s-catalog-field">
                <label htmlFor="catalog-min" className="s-catalog-label">
                  {t("catalog.minPrice")}
                </label>
                <input
                  id="catalog-min"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className="s-catalog-input s-input--ltr"
                  dir="ltr"
                  value={draft.min}
                  onChange={(event) => setDraft((prev) => ({ ...prev, min: event.target.value }))}
                />
              </div>
              <div className="s-catalog-field">
                <label htmlFor="catalog-max" className="s-catalog-label">
                  {t("catalog.maxPrice")}
                </label>
                <input
                  id="catalog-max"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className="s-catalog-input s-input--ltr"
                  dir="ltr"
                  value={draft.max}
                  onChange={(event) => setDraft((prev) => ({ ...prev, max: event.target.value }))}
                />
              </div>
              <div className="s-catalog-filter-actions">
                <button type="submit" className="s-btn s-btn--primary">
                  {t("catalog.apply")}
                </button>
                <button
                  type="button"
                  className="s-btn s-btn--ghost"
                  onClick={clearFilters}
                  disabled={activeCount === 0 && query.sort === "featured"}
                >
                  <X size={15} aria-hidden="true" />
                  {t("catalog.clear")}
                </button>
              </div>
            </div>
          </form>
        </div>

        {products.length === 0 ? (
          <div className="s-catalog-empty">
            <h2>{t("catalog.empty")}</h2>
            <p>{t("catalog.emptyHint")}</p>
            <Link href="/products" className="s-btn s-btn--primary">
              {t("notFound.products")}
            </Link>
          </div>
        ) : (
          <div className="s-product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="s-pagination" aria-label={t("catalog.pageOf", { page, total: totalPages })}>
            <Link
              href={`${basePath}${buildQuery(query, { page: Math.max(1, page - 1) })}`}
              className={cn("s-btn s-btn--ghost", page <= 1 && "is-disabled")}
              aria-disabled={page <= 1}
              tabIndex={page <= 1 ? -1 : undefined}
            >
              <ArrowLeft size={16} className="s-flip-rtl" aria-hidden="true" />
              {t("catalog.prev")}
            </Link>
            <span className="s-pagination-info">
              {t("catalog.pageOf", {
                page: page.toLocaleString(lang === "fa" ? "fa-IR" : "en-US"),
                total: totalPages.toLocaleString(lang === "fa" ? "fa-IR" : "en-US"),
              })}
            </span>
            <Link
              href={`${basePath}${buildQuery(query, { page: Math.min(totalPages, page + 1) })}`}
              className={cn("s-btn s-btn--ghost", page >= totalPages && "is-disabled")}
              aria-disabled={page >= totalPages}
              tabIndex={page >= totalPages ? -1 : undefined}
            >
              {t("catalog.next")}
              <ArrowLeft size={16} className="s-arrow-next" aria-hidden="true" />
            </Link>
          </nav>
        )}
      </div>
    </main>
  );
}
