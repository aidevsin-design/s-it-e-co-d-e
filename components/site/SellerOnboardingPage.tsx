"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  FileText,
  Globe,
  Loader2,
  Phone,
  Send,
  Store,
  XCircle,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { SellerApplication, SellerApplicationStatus } from "@/lib/repositories/sellers";
import type { User } from "@/lib/types";
import { cn, pick } from "@/lib/utils";

type Notice = { kind: "ok" | "err"; text: string };

const COPY = {
  fa: {
    eyebrow: "شروع فروش در کُدرا",
    title: "درخواست فروشندگی",
    lead: "اگر محصول دیجیتال (اسکریپت، ربات، قالب، API یا اتوماسیون) برای فروش دارید، فرم زیر را پر کنید. درخواست شما توسط مدیر بررسی و نتیجه در همین صفحه نمایش داده می‌شود.",
    back: "بازگشت به فروشندگان",
    storeName: "نام فروشگاه",
    storeNamePh: "مثلاً استودیو نوا",
    storeNameHint: "این نام در فهرست فروشندگان نمایش داده می‌شود.",
    description: "توضیح فروشگاه و محصولات",
    descriptionPh: "چه محصولاتی می‌سازید و چه مشکلی را حل می‌کنند؟",
    descriptionHint: "حداقل ۱۰ و حداکثر ۱۰۰۰ کاراکتر.",
    website: "وب‌سایت (اختیاری)",
    websitePh: "https://example.com",
    phone: "شماره تماس (اختیاری)",
    phonePh: "09123456789",
    phoneHint: "فقط برای هماهنگی بررسی؛ در فهرست عمومی نمایش داده نمی‌شود.",
    submit: "ثبت درخواست",
    submitting: "در حال ثبت…",
    errorGeneric: "ثبت درخواست ناموفق بود.",
    networkError: "ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید.",
    successNotice: "درخواست فروشندگی شما ثبت شد و در صف بررسی مدیر قرار گرفت.",
    statusTitle: "وضعیت درخواست‌های من",
    statusEmpty: "هنوز درخواستی ثبت نکرده‌اید.",
    alreadySellerTitle: "شما فروشندهٔ تأییدشده هستید",
    alreadySellerText: "نقش فروشنده روی حساب شما فعال است و پروفایلتان در فهرست فروشندگان منتشر شده است.",
    viewDirectory: "مشاهده فهرست فروشندگان",
    pendingTitle: "درخواست شما در انتظار بررسی است",
    pendingText: "تا زمانی که مدیر درخواست را بررسی نکند، امکان ثبت درخواست تازه وجود ندارد. نتیجه در همین صفحه به‌روزرسانی می‌شود.",
    rejectedNote: "درخواست قبلی شما رد شد؛ می‌توانید پس از اصلاح، درخواست تازه‌ای ثبت کنید.",
    status: {
      pending: "در انتظار بررسی",
      approved: "تأییدشده",
      rejected: "ردشده",
    } as Record<SellerApplicationStatus, string>,
    reviewedAt: "تاریخ بررسی",
    submittedAt: "تاریخ ثبت",
    reviewNote: "یادداشت بررسی",
    howTitle: "پس از تأیید چه می‌شود؟",
    howSteps: [
      "نقش فروشنده به حساب کاربری شما اضافه می‌شود.",
      "پروفایل فروشگاه شما با نامی که وارد کردید در صفحه فروشندگان منتشر می‌شود.",
      "محصولات منتشرشدهٔ شما در کنار نام فروشگاه در فهرست فروشندگان شمرده می‌شوند.",
    ],
    honesty: "این فرم داده را در پایگاه‌داده ذخیره می‌کند؛ خبر یا تأیید خودکاری ارسال نمی‌شود.",
  },
  en: {
    eyebrow: "Sell on Kodra",
    title: "Seller application",
    lead: "If you have a digital product (script, bot, theme, API or automation) to sell, fill in the form below. An admin reviews your request and the result is shown on this page.",
    back: "Back to sellers",
    storeName: "Store name",
    storeNamePh: "e.g. Nova Studio",
    storeNameHint: "This name is shown in the seller directory.",
    description: "Store and product description",
    descriptionPh: "What do you build and what problem does it solve?",
    descriptionHint: "At least 10 and up to 1000 characters.",
    website: "Website (optional)",
    websitePh: "https://example.com",
    phone: "Contact phone (optional)",
    phonePh: "09123456789",
    phoneHint: "Used only for review coordination; never shown publicly.",
    submit: "Submit application",
    submitting: "Submitting…",
    errorGeneric: "Could not submit the application.",
    networkError: "Could not reach the server. Please try again.",
    successNotice: "Your seller application was submitted and is queued for admin review.",
    statusTitle: "My applications",
    statusEmpty: "You have not submitted any application yet.",
    alreadySellerTitle: "You are an approved seller",
    alreadySellerText: "The seller role is active on your account and your profile is published in the seller directory.",
    viewDirectory: "View seller directory",
    pendingTitle: "Your application is awaiting review",
    pendingText: "You cannot submit a new application until an admin reviews the pending one. The result updates on this page.",
    rejectedNote: "Your previous application was rejected; you can submit a new one after fixing the issues.",
    status: {
      pending: "Pending review",
      approved: "Approved",
      rejected: "Rejected",
    } as Record<SellerApplicationStatus, string>,
    reviewedAt: "Reviewed at",
    submittedAt: "Submitted at",
    reviewNote: "Review note",
    howTitle: "What happens after approval?",
    howSteps: [
      "The seller role is added to your account.",
      "Your store profile is published on the sellers page using the name you entered.",
      "Your published products are counted next to your store name in the directory.",
    ],
    honesty: "This form stores data in the database; no automatic approval is performed.",
  },
} as const;

type ApplicationsResponse = {
  ok?: boolean;
  applications?: SellerApplication[];
  seller?: boolean;
  error?: string;
};

function formatDate(value: string, lang: "fa" | "en"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return value;
  }
}

function statusTone(status: SellerApplicationStatus): string {
  if (status === "approved") return "is-approved";
  if (status === "rejected") return "is-rejected";
  return "is-pending";
}

export function SellerOnboardingPage({
  user,
  initialApplications,
  initialSeller,
}: {
  user: Pick<User, "name" | "email" | "phone" | "roles">;
  initialApplications: SellerApplication[];
  initialSeller: boolean;
}) {
  const { lang } = useStore();
  const copy = COPY[lang];
  const fa = lang === "fa";

  const [applications, setApplications] = useState<SellerApplication[]>(initialApplications);
  const [isSeller, setIsSeller] = useState(initialSeller);
  const [storeName, setStoreName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const pending = applications.find((item) => item.status === "pending") ?? null;
  const latest = applications[0] ?? null;
  const lastRejected = !pending && latest?.status === "rejected" ? latest : null;
  const canApply = !isSeller && !pending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !canApply) return;

    if (storeName.trim().length < 2) {
      setNotice({ kind: "err", text: fa ? "نام فروشگاه را وارد کنید." : "Enter a store name." });
      return;
    }
    if (description.trim().length < 10) {
      setNotice({
        kind: "err",
        text: fa ? "توضیح فروشگاه حداقل ۱۰ کاراکتر باشد." : "Description must be at least 10 characters.",
      });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      const response = await fetch("/api/seller/applications", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: storeName.trim(),
          description: description.trim(),
          website: website.trim(),
          phone: phone.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        application?: SellerApplication;
        error?: string;
      } | null;
      if (!response.ok || !data?.ok || !data.application) {
        setNotice({ kind: "err", text: data?.error || copy.errorGeneric });
        return;
      }
      setApplications((prev) => [data.application!, ...prev]);
      setStoreName("");
      setDescription("");
      setWebsite("");
      setPhone("");
      setNotice({ kind: "ok", text: copy.successNotice });
    } catch {
      setNotice({ kind: "err", text: copy.networkError });
    } finally {
      setSubmitting(false);
    }
  }

  async function reloadApplications() {
    try {
      const response = await fetch("/api/seller/applications", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as ApplicationsResponse | null;
      if (!response.ok || !data?.ok || !Array.isArray(data.applications)) return;
      setApplications(data.applications);
      setIsSeller(Boolean(data.seller));
    } catch {
      /* keep previous state */
    }
  }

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
            <Link href="/sellers" className="s-btn s-btn--soft s-btn--sm">
              <ArrowLeft size={15} className="s-flip-rtl" aria-hidden="true" />
              {copy.back}
            </Link>
            <span className="pg-badge">
              <BadgeCheck size={13} aria-hidden="true" />
              {pick(user.name, lang)} · <span dir="ltr">{user.email || user.phone}</span>
            </span>
          </div>
        </div>
      </section>

      <div className="s-container pg-section">
        {notice && (
          <div
            className={cn(
              "pg-callout",
              notice.kind === "ok" ? "pg-callout--success" : "pg-callout--danger",
            )}
            role="status"
          >
            {notice.kind === "ok" ? (
              <CheckCircle2 size={17} aria-hidden="true" />
            ) : (
              <AlertTriangle size={17} aria-hidden="true" />
            )}
            <p>{notice.text}</p>
          </div>
        )}

        {isSeller && (
          <div className="pg-callout pg-callout--success" role="status">
            <CheckCircle2 size={17} aria-hidden="true" />
            <div>
              <strong>{copy.alreadySellerTitle}</strong>
              <p>
                {copy.alreadySellerText}{" "}
                <Link href="/sellers" className="pg-link">
                  {copy.viewDirectory}
                </Link>
              </p>
            </div>
          </div>
        )}

        {!isSeller && pending && (
          <div className="pg-callout pg-callout--warn" role="status">
            <Clock3 size={17} aria-hidden="true" />
            <div>
              <strong>{copy.pendingTitle}</strong>
              <p>{copy.pendingText}</p>
            </div>
          </div>
        )}

        {lastRejected && (
          <div className="pg-callout pg-callout--warn" role="status">
            <XCircle size={17} aria-hidden="true" />
            <div>
              <strong>{copy.rejectedNote}</strong>
              {lastRejected.reviewNote && (
                <p>
                  {copy.reviewNote}: {lastRejected.reviewNote}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="sel-apply">
          {canApply ? (
            <form className="sel-form-card pg-form" onSubmit={handleSubmit} noValidate>
              <div className="pg-field">
                <label htmlFor="seller-store-name">{copy.storeName}</label>
                <input
                  id="seller-store-name"
                  className="pg-input"
                  value={storeName}
                  onChange={(event) => setStoreName(event.target.value)}
                  placeholder={copy.storeNamePh}
                  maxLength={80}
                  required
                  disabled={submitting}
                />
                <small>{copy.storeNameHint}</small>
              </div>

              <div className="pg-field">
                <label htmlFor="seller-description">{copy.description}</label>
                <textarea
                  id="seller-description"
                  className="pg-textarea"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={copy.descriptionPh}
                  maxLength={1000}
                  required
                  disabled={submitting}
                />
                <small>
                  {copy.descriptionHint} ({description.length.toLocaleString(fa ? "fa-IR" : "en-US")}/1000)
                </small>
              </div>

              <div className="pg-form-grid">
                <div className="pg-field">
                  <label htmlFor="seller-website">{copy.website}</label>
                  <input
                    id="seller-website"
                    className="pg-input"
                    dir="ltr"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                    placeholder={copy.websitePh}
                    maxLength={200}
                    inputMode="url"
                    disabled={submitting}
                  />
                </div>
                <div className="pg-field">
                  <label htmlFor="seller-phone">{copy.phone}</label>
                  <input
                    id="seller-phone"
                    className="pg-input"
                    dir="ltr"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder={copy.phonePh}
                    maxLength={20}
                    inputMode="tel"
                    disabled={submitting}
                  />
                  <small>{copy.phoneHint}</small>
                </div>
              </div>

              <div className="pg-submit-row">
                <button type="submit" className="s-btn s-btn--primary" disabled={submitting}>
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Send size={16} aria-hidden="true" />
                  )}
                  {submitting ? copy.submitting : copy.submit}
                </button>
              </div>
              <p className="pg-section-sub">{copy.honesty}</p>
            </form>
          ) : (
            <div className="pg-card">
              <h3>{isSeller ? copy.alreadySellerTitle : copy.pendingTitle}</h3>
              <p>{isSeller ? copy.alreadySellerText : copy.pendingText}</p>
              <div className="pg-card-foot">
                <button type="button" className="s-btn s-btn--soft s-btn--sm" onClick={() => void reloadApplications()}>
                  {fa ? "به‌روزرسانی وضعیت" : "Refresh status"}
                </button>
                <Link href="/sellers" className="s-btn s-btn--ghost s-btn--sm">
                  {copy.viewDirectory}
                </Link>
              </div>
            </div>
          )}

          <aside className="sel-side">
            <div className="pg-card">
              <h3>
                <BadgeCheck size={15} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }} />{" "}
                {copy.howTitle}
              </h3>
              <ol className="doc-steps">
                {copy.howSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <section className="pg-card" aria-labelledby="seller-apps-title">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <h3 id="seller-apps-title">
                  <FileText size={15} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }} />{" "}
                  {copy.statusTitle}
                </h3>
                <button
                  type="button"
                  className="s-btn s-btn--ghost s-btn--sm"
                  onClick={() => void reloadApplications()}
                >
                  {fa ? "به‌روزرسانی" : "Refresh"}
                </button>
              </div>
              {applications.length === 0 ? (
                <p>{copy.statusEmpty}</p>
              ) : (
                <ul style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {applications.map((application) => (
                    <li
                      key={application.id}
                      style={{
                        border: "1px solid var(--s-border)",
                        borderRadius: 12,
                        padding: "10px 12px",
                        background: "var(--s-surface-2)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <strong style={{ fontSize: "0.85rem", color: "var(--s-ink)" }}>
                          {application.storeName}
                        </strong>
                        <span
                          className={cn("pg-badge", statusTone(application.status))}
                          style={
                            application.status === "approved"
                              ? { background: "var(--s-success-soft)", color: "var(--s-success)" }
                              : application.status === "rejected"
                                ? { background: "var(--s-danger-soft)", color: "var(--s-danger)" }
                                : undefined
                          }
                        >
                          {copy.status[application.status]}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.72rem", color: "var(--s-muted)" }}>
                        {copy.submittedAt}: {formatDate(application.createdAt, lang)}
                      </span>
                      {application.reviewedAt && (
                        <span style={{ fontSize: "0.72rem", color: "var(--s-muted)" }}>
                          {copy.reviewedAt}: {formatDate(application.reviewedAt, lang)}
                        </span>
                      )}
                      {application.reviewNote && (
                        <span style={{ fontSize: "0.76rem", color: "var(--s-ink-soft)" }}>
                          {copy.reviewNote}: {application.reviewNote}
                        </span>
                      )}
                      {application.website && (
                        <a
                          href={application.website}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="pg-link"
                          style={{ fontSize: "0.74rem", display: "inline-flex", alignItems: "center", gap: 4 }}
                          dir="ltr"
                        >
                          <Globe size={12} aria-hidden="true" />
                          {application.website}
                        </a>
                      )}
                      {application.phone && (
                        <span style={{ fontSize: "0.72rem", color: "var(--s-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Phone size={12} aria-hidden="true" />
                          <span dir="ltr">{application.phone}</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
