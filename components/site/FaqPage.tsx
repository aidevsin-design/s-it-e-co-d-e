"use client";

import Link from "next/link";
import { ArrowLeft, CircleHelp, LifeBuoy, PackageSearch, Store } from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { FAQ_GROUPS } from "@/lib/faq";

export function FaqPage() {
  const { lang, t } = useStore();
  const fa = lang === "fa";

  return (
    <main className="pg-main" id="main-content">
      <section className="pg-hero">
        <div className="s-container">
          <span className="s-eyebrow">
            <CircleHelp size={14} aria-hidden="true" />
            {fa ? "راهنمای کُدرا" : "Kodra help center"}
          </span>
          <h1 className="pg-title">{fa ? "پرسش‌های متداول" : "Frequently asked questions"}</h1>
          <p className="pg-lead">
            {fa
              ? "پاسخ روشن و صادقانه به پرسش‌های رایج درباره خرید، پرداخت (که هنوز غیرفعال است)، تحویل، فروشندگی و ابزارهای هوش مصنوعی."
              : "Clear, honest answers about shopping, payment (still disabled), delivery, selling and the AI tools."}
          </p>
          <div className="pg-actions">
            <Link href="/support" className="s-btn s-btn--primary s-btn--sm">
              <LifeBuoy size={15} aria-hidden="true" />
              {fa ? "تماس با پشتیبانی" : "Contact support"}
            </Link>
            <Link href="/order-tracking" className="s-btn s-btn--soft s-btn--sm">
              <PackageSearch size={15} aria-hidden="true" />
              {fa ? "پیگیری سفارش" : "Track an order"}
            </Link>
            <Link href="/sellers" className="s-btn s-btn--ghost s-btn--sm">
              <Store size={15} aria-hidden="true" />
              {fa ? "فروشندگان" : "Sellers"}
            </Link>
          </div>
        </div>
      </section>

      <div className="s-container pg-section">
        {FAQ_GROUPS.map((group) => (
          <section key={group.id} className="pg-section" aria-labelledby={`faq-${group.id}`}>
            <div className="pg-section-head">
              <div>
                <h2 className="pg-section-title" id={`faq-${group.id}`}>
                  {fa ? group.title.fa : group.title.en}
                </h2>
              </div>
              <span className="pg-badge">{group.entries.length.toString()}</span>
            </div>
            <div className="faq-list">
              {group.entries.map((entry) => (
                <details key={entry.id} className="faq-item">
                  <summary>{fa ? entry.question.fa : entry.question.en}</summary>
                  <p className="faq-answer">{fa ? entry.answer.fa : entry.answer.en}</p>
                </details>
              ))}
            </div>
          </section>
        ))}

        <div className="pg-callout pg-callout--info">
          <LifeBuoy size={17} aria-hidden="true" />
          <div>
            <strong>{fa ? "پاسخ پرسشتان را پیدا نکردید؟" : "Didn't find your answer?"}</strong>
            <p>
              {fa
                ? "از صفحه پشتیبانی راه‌های تماس و ساعات پاسخ‌گویی را ببینید."
                : "See the support page for contact channels and support hours."}{" "}
              <Link href="/support" className="pg-link">
                {t("footer.support")}
              </Link>
            </p>
          </div>
        </div>

        <div className="pg-actions">
          <Link href="/" className="s-btn s-btn--ghost s-btn--sm">
            <ArrowLeft size={15} className="s-flip-rtl" aria-hidden="true" />
            {fa ? "بازگشت به خانه" : "Back to home"}
          </Link>
        </div>
      </div>
    </main>
  );
}
