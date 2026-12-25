"use client";

import Link from "next/link";
import { ArrowRight, Home, SearchX } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";

export function NotFoundView() {
  const { t } = useStore();
  return (
    <main id="main-content" className="s-main s-notfound">
      <div className="s-container">
        <div className="s-notfound-card">
          <span className="s-notfound-code" aria-hidden="true">
            404
          </span>
          <SearchX size={40} strokeWidth={1.5} aria-hidden="true" />
          <span className="s-eyebrow">{t("notFound.eyebrow")}</span>
          <h1>{t("notFound.title")}</h1>
          <p>{t("notFound.text")}</p>
          <div className="s-notfound-actions">
            <Link href="/" className="s-btn s-btn--primary s-btn--lg">
              <Home size={17} aria-hidden="true" />
              {t("notFound.cta")}
            </Link>
            <Link href="/products" className="s-btn s-btn--ghost s-btn--lg">
              {t("notFound.products")}
              <ArrowRight size={17} className="s-flip-rtl" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
