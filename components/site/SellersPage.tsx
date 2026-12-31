"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  ExternalLink,
  Package,
  Plus,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { SellerDirectoryEntry } from "@/lib/repositories/sellers";
import { cn, pick } from "@/lib/utils";

const COPY = {
  fa: {
    eyebrow: "فروشندگان کُدرا",
    title: "سازندگان محصولات دیجیتال",
    lead: "فروشندگان تأییدشده‌ای که محصولاتشان در کُدرا منتشر شده است. هر پروفایل از درخواست واقعی فروشندگی و تأیید مدیر می‌آید.",
    startSelling: "شروع فروش",
    back: "بازگشت به فروشگاه",
    products: "محصول منتشرشده",
    joined: "عضو از",
    viewProducts: "مشاهده محصولات",
    website: "وب‌سایت",
    emptyTitle: "هنوز فروشنده‌ای در فهرست نیست",
    emptyText: "پس از تأیید اولین درخواست فروشندگی، پروفایل فروشنده در این صفحه منتشر می‌شود.",
    applying: "درخواست فروشندگی ثبت کنید",
    howTitle: "فروشنده شدن چطور کار می‌کند؟",
    howSteps: [
      "وارد حساب کاربری شوید و فرم «شروع فروش» را پر کنید.",
      "درخواست شما در پنل مدیریت بررسی می‌شود.",
      "پس از تأیید، نقش فروشنده به حساب شما اضافه و پروفایلتان اینجا منتشر می‌شود.",
    ],
    honesty: "فهرست فروشندگان از پروفایل‌های تأییدشدهٔ پایگاه‌داده خوانده می‌شود و شامل حساب‌های ساختگی نیست.",
  },
  en: {
    eyebrow: "Kodra sellers",
    title: "Makers of digital products",
    lead: "Approved sellers with published products on Kodra. Every profile comes from a real seller application approved by an admin.",
    startSelling: "Start selling",
    back: "Back to store",
    products: "published products",
    joined: "Member since",
    viewProducts: "View products",
    website: "Website",
    emptyTitle: "No sellers listed yet",
    emptyText: "Once the first seller application is approved, its profile is published on this page.",
    applying: "Submit a seller application",
    howTitle: "How selling works",
    howSteps: [
      "Sign in and fill in the “Start selling” form.",
      "Your application is reviewed in the admin panel.",
      "After approval, the seller role is added to your account and your profile is published here.",
    ],
    honesty: "The seller directory is read from approved profiles in the database — no fabricated accounts.",
  },
} as const;

function formatDate(value: string, lang: "fa" | "en"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", {
      year: "numeric",
      month: "long",
    }).format(date);
  } catch {
    return value;
  }
}

function initialOf(name: string): string {
  return (name.trim().charAt(0) || "؟").toUpperCase();
}

export function SellersPage({ sellers }: { sellers: SellerDirectoryEntry[] }) {
  const { lang, user } = useStore();
  const copy = COPY[lang];
  const fa = lang === "fa";
  const totalProducts = sellers.reduce((sum, seller) => sum + seller.productsCount, 0);

  return (
    <main className="pg-main" id="main-content">
      <section className="pg-hero">
        <div className="s-container">
          <span className="s-eyebrow">
            <Store size={14} aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h1 className="pg-title">{copy.title}</h1>
          <p className="pg-lead">{copy.lead}</p>
          <div className="pg-actions">
            <Link href="/seller/onboarding" className="s-btn s-btn--primary s-btn--sm">
              <Plus size={15} aria-hidden="true" />
              {copy.startSelling}
            </Link>
            {user && (
              <Link href="/seller/onboarding" className="s-btn s-btn--soft s-btn--sm">
                <BadgeCheck size={15} aria-hidden="true" />
                {fa ? "وضعیت درخواست من" : "My application status"}
              </Link>
            )}
            <Link href="/" className="s-btn s-btn--ghost s-btn--sm">
              <ArrowLeft size={15} className="s-flip-rtl" aria-hidden="true" />
              {copy.back}
            </Link>
          </div>
        </div>
      </section>

      <div className="s-container pg-section">
        <div className="pg-grid">
          <article className="pg-card">
            <span className="pg-card-icon" aria-hidden="true">
              <Users size={19} />
            </span>
            <h3>{fa ? "فروشندگان تأییدشده" : "Approved sellers"}</h3>
            <p style={{ fontSize: "1.5rem", fontWeight: 900, color: "var(--s-ink)" }}>
              {new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(sellers.length)}
            </p>
          </article>
          <article className="pg-card">
            <span className="pg-card-icon" aria-hidden="true">
              <Package size={19} />
            </span>
            <h3>{fa ? "محصولات منتشرشده" : "Published products"}</h3>
            <p style={{ fontSize: "1.5rem", fontWeight: 900, color: "var(--s-ink)" }}>
              {new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(totalProducts)}
            </p>
          </article>
        </div>

        <section aria-labelledby="sellers-list-title" className="pg-section">
          <div className="pg-section-head">
            <div>
              <h2 className="pg-section-title" id="sellers-list-title">
                <ShieldCheck size={16} aria-hidden="true" />
                {fa ? "فهرست فروشندگان" : "Seller directory"}
              </h2>
              <p className="pg-section-sub">{copy.honesty}</p>
            </div>
          </div>

          {sellers.length === 0 ? (
            <div className="pg-empty">
              <Store size={26} aria-hidden="true" />
              <strong>{copy.emptyTitle}</strong>
              <p>{copy.emptyText}</p>
              <Link href="/seller/onboarding" className="s-btn s-btn--primary s-btn--sm">
                <Plus size={15} aria-hidden="true" />
                {copy.applying}
              </Link>
            </div>
          ) : (
            <div className="sel-grid">
              {sellers.map((seller) => {
                const displayName = pick(seller.displayName, lang);
                return (
                  <article key={seller.userId} className="sel-card">
                    <div className="sel-head">
                      <span className="sel-avatar" aria-hidden="true">
                        {initialOf(displayName)}
                      </span>
                      <div>
                        <strong>{displayName}</strong>
                        <small>
                          {pick(seller.ownerName, lang)} · {copy.joined}{" "}
                          {formatDate(seller.joinedAt, lang)}
                        </small>
                      </div>
                    </div>
                    {seller.description && (
                      <p>
                        {seller.description.length > 220
                          ? `${seller.description.slice(0, 220).trimEnd()}…`
                          : seller.description}
                      </p>
                    )}
                    <div className="sel-stats">
                      <span className={cn("pg-badge", seller.productsCount > 0 && "pg-badge--ok")}>
                        <Package size={12} aria-hidden="true" />
                        {new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(seller.productsCount)}{" "}
                        {copy.products}
                      </span>
                      {seller.website && (
                        <a
                          href={seller.website}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="pg-badge pg-badge--brand"
                        >
                          <ExternalLink size={12} aria-hidden="true" />
                          {copy.website}
                        </a>
                      )}
                    </div>
                    <div className="pg-card-foot">
                      <Link
                        href={`/products?q=${encodeURIComponent(displayName)}`}
                        className="s-btn s-btn--soft s-btn--sm"
                      >
                        {copy.viewProducts}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="pg-section" aria-labelledby="sellers-how-title">
          <div className="pg-section-head">
            <div>
              <h2 className="pg-section-title" id="sellers-how-title">
                <BadgeCheck size={16} aria-hidden="true" />
                {copy.howTitle}
              </h2>
            </div>
          </div>
          <ol className="doc-steps">
            {copy.howSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="pg-callout pg-callout--info">
            <BadgeCheck size={17} aria-hidden="true" />
            <div>
              <strong>{fa ? "آماده شروع هستید؟" : "Ready to start?"}</strong>
              <p>
                {fa
                  ? "فرم کوتاه درخواست فروشندگی را پر کنید؛ نتیجه بررسی در همان صفحه نمایش داده می‌شود."
                  : "Fill in the short seller application form; the review result appears on the same page."}{" "}
                <Link href="/seller/onboarding" className="pg-link">
                  {copy.startSelling}
                </Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
