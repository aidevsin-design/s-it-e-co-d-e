"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Zap } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Icon } from "@/lib/icons";
import { cn, pick, randomImage } from "@/lib/utils";

const FAQ_KEYS = [
  { q: "home.faq.q1", a: "home.faq.a1" },
  { q: "home.faq.q2", a: "home.faq.a2" },
  { q: "home.faq.q3", a: "home.faq.a3" },
  { q: "home.faq.q4", a: "home.faq.a4" },
  { q: "home.faq.q5", a: "home.faq.a5" },
] as const;

const ROTATING_FA = ["همه کارها رو", "کسب‌وکارت رو", "فروشگاهت رو", "ایده‌ات رو", "وقتت رو"] as const;
const ROTATING_EN = ["all the work", "your business", "your store", "your idea", "your time"] as const;

function RotatingText({ phrases }: { phrases: readonly string[] }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (phrases.length <= 1) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let timeoutId: number | undefined;
    const intervalId = window.setInterval(() => {
      setVisible(false);
      timeoutId = window.setTimeout(() => {
        setIndex((i) => (i + 1) % phrases.length);
        setVisible(true);
      }, 220);
    }, 2600);
    return () => {
      window.clearInterval(intervalId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [phrases]);

  return (
    <span className="s-hero-rotate">
      <span className={cn("s-hero-rotate-text", visible ? "is-in" : "is-out")}>
        {phrases[index] ?? phrases[0]}
      </span>
    </span>
  );
}

export function HomePage() {
  const { t, lang, products, categories } = useStore();
  const [activeCat, setActiveCat] = useState<string>("all");
  const [openFaq, setOpenFaq] = useState<number>(0);

  const visibleProducts = useMemo(() => {
    const list = activeCat === "all" ? products : products.filter((p) => p.category === activeCat);
    return list.slice(0, 8);
  }, [activeCat, products]);

  return (
    <main id="main-content" className="s-main">
      {/* Hero */}
      <section className="s-hero" aria-label={t("home.hero.eyebrow")}>
        <img className="s-hero-photo" src={randomImage("hero")} alt="" aria-hidden="true" />
        <div className="s-container s-hero-grid">
          <div className="s-hero-copy">
            <span className="s-hero-eyebrow">
              <span className="s-hero-eyebrow-dot" aria-hidden="true" />
              {t("home.hero.eyebrow")}
            </span>
            <h1 className="s-hero-title">
              <span className="line">
                <RotatingText key={lang} phrases={lang === "fa" ? ROTATING_FA : ROTATING_EN} />
              </span>
              <span className="line accent">{t("home.hero.titleA")}</span>
              <span className="line">{t("home.hero.titleB")}</span>
            </h1>
            <p className="s-hero-lead">{t("home.hero.lead")}</p>
            <div className="s-hero-actions">
              <Link href="/products" className="s-btn s-btn--primary s-btn--lg">
                {t("home.hero.ctaPrimary")}
                <ArrowLeft size={18} className="s-flip-rtl" aria-hidden="true" />
              </Link>
              <Link href="/categories/bots" className="s-btn s-btn--ghost s-btn--lg">
                {t("home.hero.ctaSecondary")}
              </Link>
            </div>
            <div className="s-hero-trust">
              <div className="s-hero-trust-item"><strong className="s-mono">۱۲٬۴۰۰+</strong><span>{t("home.hero.trustA")}</span></div>
              <div className="s-hero-trust-item"><strong className="s-mono">۴.۸/۵</strong><span>{t("home.hero.trustB")}</span></div>
              <div className="s-hero-trust-item"><strong className="s-mono">۱۰ دقیقه</strong><span>{t("home.hero.trustC")}</span></div>
            </div>
          </div>

          <div className="s-hero-visual" aria-hidden="true">
            <div className="s-hero-frame">
              <div className="s-hero-frame-bar">
                <div className="s-hero-frame-dots"><i /><i /><i /></div>
                <span className="s-hero-frame-title">kodra.ir/dashboard</span>
              </div>
              <div className="s-hero-frame-body">
                <div className="s-mock">
                  <div className="s-mock-side">
                    <div className="s-mock-side-brand"><span /> <b>کدرا</b></div>
                    <div className="s-mock-nav-item" />
                    <div className="s-mock-nav-item" />
                    <div className="s-mock-nav-item" />
                    <div className="s-mock-nav-item" />
                    <div className="s-mock-nav-item" />
                  </div>
                  <div className="s-mock-main">
                    <div className="s-mock-stats">
                      <div className="s-mock-stat"><span className="s-mock-stat-label" /><span className="s-mock-stat-value green">۴۲.۳M</span></div>
                      <div className="s-mock-stat"><span className="s-mock-stat-label" /><span className="s-mock-stat-value">۱۲۸</span></div>
                      <div className="s-mock-stat"><span className="s-mock-stat-label" /><span className="s-mock-stat-value">۹۹.۸٪</span></div>
                    </div>
                    <div className="s-mock-chart">
                      {[28, 46, 38, 62, 52, 78, 58].map((h, i) => (
                        <span key={i} className={cn("s-mock-bar", i === 5 && "is-hi")} style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="s-hero-float s-hero-float-a">
              <span className="s-float-icon green"><Check size={20} /></span>
              <span>
                <span className="s-float-title">{t("home.hero.floatTitle")}</span>
                <span className="s-float-meta">{t("home.hero.floatMeta")}</span>
              </span>
            </div>
            <div className="s-hero-float s-hero-float-b">
              <span className="s-float-icon amber"><Zap size={20} /></span>
              <span>
                <span className="s-float-title">{t("home.hero.receiptBadge")}</span>
                <span className="s-float-meta">{t("home.hero.cardPrice")}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <div className="s-trust-strip">
        <div className="s-container s-trust-strip-inner">
          <span className="s-trust-item"><Icon name="ShieldCheck" size={18} />{t("footer.trust1")}</span>
          <span className="s-trust-item"><Icon name="Download" size={18} />{t("footer.trust3")}</span>
          <span className="s-trust-item"><Icon name="Headphones" size={18} />{t("footer.trust2")}</span>
          <span className="s-trust-item"><Icon name="KeyRound" size={18} />{lang === "fa" ? "لایسنس معتبر و قابل تمدید" : "Valid, renewable licenses"}</span>
          <span className="s-trust-item"><Icon name="History" size={18} />{lang === "fa" ? "آپدیت مادام‌العمر" : "Lifetime updates"}</span>
        </div>
      </div>

      {/* Categories */}
      <section className="s-section" aria-labelledby="categories-title">
        <div className="s-container">
          <div className="s-section-head-row">
            <div className="s-section-head">
              <span className="s-eyebrow">{t("home.categories.eyebrow")}</span>
              <h2 id="categories-title" className="s-section-title">{t("home.categories.title")}</h2>
              <p className="s-section-lead">{t("home.categories.lead")}</p>
            </div>
            <Link href="/products" className="s-btn s-btn--ghost">{t("home.categories.all")}</Link>
          </div>

          <div className="s-cat-grid">
            {categories.map((cat) => (
              <Link key={cat.key} href={`/categories/${cat.key}`} className={cn("s-cat-card", `s-tint-${cat.tint}`)}>
                <span className="s-cat-image" aria-hidden="true"><img src={randomImage(cat.key)} alt="" loading="lazy" /></span>
                <span className="s-cat-icon" aria-hidden="true"><Icon name={cat.icon} size={24} /></span>
                <h3 className="s-cat-name">{pick(cat.label, lang)}</h3>
                <p className="s-cat-desc">{pick(cat.description, lang)}</p>
                <span className="s-cat-meta">
                  {t("home.categories.productCount", { count: String(cat.count) })}
                  <ArrowLeft size={14} className="s-flip-rtl" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="s-section s-section--soft" aria-labelledby="products-title" id="products">
        <div className="s-container">
          <div className="s-section-head-row">
            <div className="s-section-head">
              <span className="s-eyebrow">{t("home.products.eyebrow")}</span>
              <h2 id="products-title" className="s-section-title">{t("home.products.title")}</h2>
              <p className="s-section-lead">{t("home.products.lead")}</p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className={cn("s-btn s-btn--sm", activeCat === "all" ? "s-btn--primary" : "s-btn--ghost")} onClick={() => setActiveCat("all")}>{t("home.products.all")}</button>
              {categories.slice(0, 4).map((cat) => (
                <button key={cat.key} type="button" className={cn("s-btn s-btn--sm", activeCat === cat.key ? "s-btn--primary" : "s-btn--ghost")} onClick={() => setActiveCat(cat.key)}>
                  {pick(cat.shortLabel, lang)}
                </button>
              ))}
            </div>
          </div>

          {visibleProducts.length === 0 ? (
            <p className="s-catalog-empty-inline">{t("home.products.empty")}</p>
          ) : (
            <div className="s-product-grid">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Seller CTA */}
      <section className="s-section">
        <div className="s-container">
          <div className="s-seller-banner">
            <img className="s-seller-bg" src={randomImage("seller")} alt="" aria-hidden="true" />
            <div className="s-seller-copy">
              <span className="s-eyebrow">{t("home.seller.eyebrow")}</span>
              <h2 className="s-seller-title">{t("home.seller.title")}</h2>
              <p className="s-seller-text">{t("home.seller.text")}</p>
              <ul className="s-seller-points">
                <li><Check size={18} aria-hidden="true" />{t("home.seller.point1")}</li>
                <li><Check size={18} aria-hidden="true" />{t("home.seller.point2")}</li>
                <li><Check size={18} aria-hidden="true" />{t("home.seller.point3")}</li>
              </ul>
              <div className="s-seller-actions">
                <Link href="/login?mode=signup" className="s-btn s-btn--primary s-btn--lg">{t("home.seller.cta")}</Link>
                <Link href="/products" className="s-btn s-btn--ghost s-btn--lg" style={{ borderColor: "rgba(255,255,255,0.25)", color: "#eef6f3" }}>{t("home.seller.ctaSecondary")}</Link>
              </div>
            </div>
            <div className="s-seller-visual" aria-hidden="true">
              <div className="s-seller-panel">
                <div className="s-seller-panel-head">
                  <span><Icon name="ChartColumn" size={16} />{t("home.seller.cardTitle")}</span>
                  <span style={{ color: "#8fdcc2" }}>{t("home.seller.cardGrowth")}</span>
                </div>
                <div className="s-seller-panel-value">{t("home.seller.cardValue")}</div>
                <div className="s-seller-panel-meta">{t("home.seller.cardNext")} · {t("home.seller.cardSales")}: {t("home.seller.cardSalesValue")}</div>
                <div className="s-seller-bars">
                  {[34, 52, 40, 68, 56, 84, 72].map((h, i) => (
                    <span key={i} className={cn("s-seller-bar", i === 5 && "is-hi")} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="s-section s-section--soft" aria-labelledby="faq-title">
        <div className="s-container">
          <div className="s-section-head">
            <span className="s-eyebrow">{t("home.faq.eyebrow")}</span>
            <h2 id="faq-title" className="s-section-title">{t("home.faq.title")}</h2>
          </div>
          <div className="s-faq-list">
            {FAQ_KEYS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.q} className={cn("s-faq-item", isOpen && "is-open")}>
                  <button
                    type="button"
                    className="s-faq-q"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    id={`faq-btn-${index}`}
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                  >
                    <span>{t(item.q)}</span>
                    <ChevronDown size={20} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="s-faq-a" id={`faq-panel-${index}`} role="region" aria-labelledby={`faq-btn-${index}`}>
                      <p>{t(item.a)}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
