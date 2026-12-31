"use client";

import Link from "next/link";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { MIX_FONT_ID } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/** صفحهٔ نمایش و انتخاب همهٔ فونت‌های موجود در public/fonts. */
export function TypographyShowcase() {
  const { font, fonts, setFont, lang, t } = useStore();

  const primary = fonts.filter((item) => item.id !== MIX_FONT_ID);
  const mix = fonts.find((item) => item.id === MIX_FONT_ID);

  return (
    <main id="main-content" className="s-main ty-main">
      <section className="ty-hero">
        <div className="s-container">
          <span className="s-eyebrow">{t("typography.eyebrow")}</span>
          <h1 className="ty-title">{t("typography.title")}</h1>
          <p className="ty-lead">{t("typography.lead")}</p>
          <div className="ty-actions">
            <Link href="/" className="s-btn s-btn--ghost">
              <ArrowLeft size={17} className="s-flip-rtl" aria-hidden="true" />
              {t("typography.back")}
            </Link>
            <button
              type="button"
              className={cn("s-btn", font.id === MIX_FONT_ID ? "s-btn--primary" : "s-btn--ghost")}
              onClick={() => setFont(MIX_FONT_ID)}
            >
              <RotateCcw size={16} aria-hidden="true" />
              {t("typography.reset")}
            </button>
          </div>
        </div>
      </section>

      <section className="s-section">
        <div className="s-container">
          {mix && (
            <button
              type="button"
              className={cn("ty-active-card", font.id === MIX_FONT_ID && "is-active")}
              onClick={() => setFont(MIX_FONT_ID)}
              aria-pressed={font.id === MIX_FONT_ID}
            >
              <span className="ty-card-head">
                <span>
                  <strong>{lang === "fa" ? mix.label : mix.labelEn}</strong>
                  <small>{lang === "fa" ? mix.note : "Default; each section uses its own family"}</small>
                </span>
                {font.id === MIX_FONT_ID && (
                  <span className="ty-active-pill">
                    <Check size={14} aria-hidden="true" />
                    {t("typography.active")}
                  </span>
                )}
              </span>
              <span className="ty-sample ty-sample--mix" dir="auto">
                {t("typography.sample")}
              </span>
            </button>
          )}

          <div className="ty-grid">
            {primary.map((item) => {
              const active = item.id === font.id;
              return (
                <article key={item.id} className={cn("ty-card", active && "is-active")}>
                  <div className="ty-card-head">
                    <span>
                      <strong>{lang === "fa" ? item.label : item.labelEn}</strong>
                      <small>{lang === "fa" ? item.note : item.id}</small>
                    </span>
                    {active && (
                      <span className="ty-active-pill">
                        <Check size={14} aria-hidden="true" />
                        {t("typography.active")}
                      </span>
                    )}
                  </div>
                  <p className="ty-sample" style={{ fontFamily: item.family }} dir="auto">
                    {t("typography.sample")}
                  </p>
                  <p className="ty-sample ty-sample--soft" style={{ fontFamily: item.family }} dir="auto">
                    {lang === "fa"
                      ? "طراحی سفارشی، لایسنس معتبر و تحویل خودکار."
                      : "Crafted design, valid license and instant delivery."}
                  </p>
                  <div className="ty-card-foot">
                    <code className="s-mono">{item.id}</code>
                    <button
                      type="button"
                      className={cn("s-btn s-btn--sm", active ? "s-btn--primary" : "s-btn--soft")}
                      onClick={() => setFont(item.id)}
                      aria-pressed={active}
                    >
                      {active ? t("typography.active") : t("typography.apply")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
