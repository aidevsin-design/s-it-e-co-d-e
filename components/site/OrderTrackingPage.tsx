"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock3,
  CreditCard,
  PackageSearch,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import type { LocalizedText } from "@/lib/types";
import { cn } from "@/lib/utils";

type TrackedStatus = "pending_payment" | "paid" | "cancelled" | "failed" | "refunded";

type TrackedItem = {
  productName: LocalizedText;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  delivery: string[];
};

type TrackedOrder = {
  orderNumber: string;
  status: TrackedStatus;
  currency: string;
  createdAt: string;
  updatedAt: string;
  subtotal: number;
  discountTotal: number;
  total: number;
  items: TrackedItem[];
};

type TrackResponse = {
  ok?: boolean;
  order?: TrackedOrder;
  error?: string;
};

const COPY = {
  fa: {
    eyebrow: "پیگیری سفارش",
    title: "سفارش خود را پیگیری کنید",
    lead: "شماره سفارش را همراه با ایمیل یا شماره موبایلی که هنگام ثبت سفارش ثبت شده وارد کنید تا وضعیت پرداخت و اقلام سفارش را ببینید.",
    back: "بازگشت به فروشگاه",
    orders: "سفارش‌های من",
    orderNumber: "شماره سفارش",
    orderNumberPh: "مثلاً KD-001001",
    contact: "ایمیل یا شماره موبایل",
    contactPh: "name@example.com یا 0912…",
    submit: "پیگیری سفارش",
    submitting: "در حال پیگیری…",
    hint: "فقط شماره سفارش و مشخصات تماس ثبت‌شده روی همان سفارش پذیرفته می‌شود؛ اطلاعات تماس هرگز در پاسخ نمایش داده نمی‌شود.",
    errorEmpty: "شماره سفارش و ایمیل یا شماره موبایل را وارد کنید.",
    networkError: "ارتباط با سرور برقرار نشد؛ لطفاً دوباره تلاش کنید.",
    genericError: "پیگیری سفارش ناموفق بود.",
    resultTitle: "نتیجه پیگیری",
    itemsTitle: "اقلام سفارش",
    createdAt: "تاریخ ثبت",
    updatedAt: "آخرین به‌روزرسانی",
    subtotal: "جمع اقلام",
    discount: "تخفیف",
    total: "مبلغ کل",
    toman: "تومان",
    delivery: "نوع تحویل",
    deliveryTypes: {
      file: "فایل",
      license: "لایسنس",
      service: "سرویس",
      account: "حساب کاربری",
      support: "پشتیبانی",
    } as Record<string, string>,
    status: {
      pending_payment: "در انتظار پرداخت",
      paid: "پرداخت‌شده",
      cancelled: "لغوشده",
      failed: "ناموفق",
      refunded: "بازپرداخت‌شده",
    } as Record<TrackedStatus, string>,
    steps: {
      registered: "ثبت سفارش",
      registeredHint: "سفارش در سامانه ثبت شده است.",
      payment: "پرداخت",
      paymentHint: "پس از فعال شدن درگاه، وضعیت پرداخت اینجا مشخص می‌شود.",
      paymentDone: "پرداخت این سفارش تأیید شده است.",
      delivery: "پیگیری و تحویل",
      deliveryHint: "جزئیات کامل و دانلودها در حساب کاربری شما در دسترس است.",
    },
    pendingNote: "پرداخت آنلاین هنوز فعال نشده است؛ سفارش شما در وضعیت «در انتظار پرداخت» ثبت شده و هیچ مبلغی کسر نشده است.",
    accountNote: "برای مشاهده جزئیات کامل، صورتحساب و تحویل‌ها وارد حساب کاربری خود شوید.",
    loginLink: "ورود به حساب",
    notFound: "سفارشی با این شماره و مشخصات تماس پیدا نشد. شماره سفارش و ایمیل/موبایل ثبت‌شده را بررسی کنید.",
    whyTitle: "اگر شماره سفارش را ندارید",
    whyText: "پس از ورود به حساب کاربری، همهٔ سفارش‌ها و شماره‌هایشان در صفحه «سفارش‌های من» قابل مشاهده است.",
  },
  en: {
    eyebrow: "Order tracking",
    title: "Track your order",
    lead: "Enter the order number together with the email or mobile number used when placing the order to see its payment status and items.",
    back: "Back to store",
    orders: "My orders",
    orderNumber: "Order number",
    orderNumberPh: "e.g. KD-001001",
    contact: "Email or mobile number",
    contactPh: "name@example.com or 0912…",
    submit: "Track order",
    submitting: "Checking…",
    hint: "Only the order number and the contact details recorded on that order are accepted; contact details are never returned in the response.",
    errorEmpty: "Enter the order number and your email or mobile number.",
    networkError: "Could not reach the server. Please try again.",
    genericError: "Order tracking failed.",
    resultTitle: "Tracking result",
    itemsTitle: "Order items",
    createdAt: "Placed at",
    updatedAt: "Last updated",
    subtotal: "Subtotal",
    discount: "Discount",
    total: "Total",
    toman: "Toman",
    delivery: "Delivery",
    deliveryTypes: {
      file: "File",
      license: "License",
      service: "Service",
      account: "Account",
      support: "Support",
    } as Record<string, string>,
    status: {
      pending_payment: "Awaiting payment",
      paid: "Paid",
      cancelled: "Cancelled",
      failed: "Failed",
      refunded: "Refunded",
    } as Record<TrackedStatus, string>,
    steps: {
      registered: "Order placed",
      registeredHint: "The order is registered in our system.",
      payment: "Payment",
      paymentHint: "Payment status appears here once the gateway is enabled.",
      paymentDone: "Payment for this order is confirmed.",
      delivery: "Tracking & delivery",
      deliveryHint: "Full details and downloads are available in your account.",
    },
    pendingNote: "Online payment is not enabled yet; your order is recorded as awaiting payment and no money has been charged.",
    accountNote: "Sign in to view full details, invoices and deliverables.",
    loginLink: "Sign in",
    notFound: "No order matches this number and contact details. Check the order number and email/mobile used.",
    whyTitle: "Don't have the order number?",
    whyText: "After signing in, all your orders and their numbers are listed on the “My orders” page.",
  },
} as const;

function formatNumber(value: number, lang: "fa" | "en"): string {
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(value);
}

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

function statusKeyClass(status: TrackedStatus): string {
  return `is-${status}`;
}

export function OrderTrackingPage() {
  const { lang, t } = useStore();
  const copy = COPY[lang];
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const trimmedNumber = orderNumber.trim();
    const trimmedContact = contact.trim();
    if (!trimmedNumber || !trimmedContact) {
      setError(copy.errorEmpty);
      return;
    }

    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: trimmedNumber, contact: trimmedContact }),
      });
      const data = (await response.json()) as TrackResponse;
      if (!response.ok || !data.ok || !data.order) {
        setError(data.error ?? copy.genericError);
        return;
      }
      setOrder(data.order);
    } catch {
      setError(copy.networkError);
    } finally {
      setLoading(false);
    }
  }

  const price = (value: number) => `${formatNumber(value, lang)} ${copy.toman}`;
  const paid = order?.status === "paid" || order?.status === "refunded";

  return (
    <main className="pg-main" id="main-content">
      <section className="pg-hero">
        <div className="s-container">
          <span className="s-eyebrow">
            <PackageSearch size={14} aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h1 className="pg-title">{copy.title}</h1>
          <p className="pg-lead">{copy.lead}</p>
          <div className="pg-actions">
            <Link href="/orders" className="s-btn s-btn--soft s-btn--sm">
              <ClipboardList size={15} aria-hidden="true" />
              {copy.orders}
            </Link>
            <Link href="/" className="s-btn s-btn--ghost s-btn--sm">
              <ArrowLeft size={15} className="s-flip-rtl" aria-hidden="true" />
              {copy.back}
            </Link>
          </div>
        </div>
      </section>

      <div className="s-container pg-section">
        <form className="trk-form pg-form" onSubmit={handleSubmit} noValidate>
          <div className="pg-form-grid">
            <div className="pg-field">
              <label htmlFor="trk-order-number">{copy.orderNumber}</label>
              <input
                id="trk-order-number"
                className="pg-input"
                dir="ltr"
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
                placeholder={copy.orderNumberPh}
                autoComplete="off"
                spellCheck={false}
                maxLength={40}
                disabled={loading}
              />
            </div>
            <div className="pg-field">
              <label htmlFor="trk-contact">{copy.contact}</label>
              <input
                id="trk-contact"
                className="pg-input"
                dir="ltr"
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                placeholder={copy.contactPh}
                autoComplete="email"
                spellCheck={false}
                maxLength={254}
                disabled={loading}
              />
            </div>
          </div>
          <div className="pg-submit-row">
            <button type="submit" className="s-btn s-btn--primary" disabled={loading}>
              <Search size={16} aria-hidden="true" />
              {loading ? copy.submitting : copy.submit}
            </button>
            <span className="pg-badge">
              <ShieldCheck size={13} aria-hidden="true" />
              {t("footer.trust1")}
            </span>
          </div>
          <p className="pg-section-sub">{copy.hint}</p>
        </form>

        {error && (
          <div className="pg-callout pg-callout--danger" role="alert">
            <AlertTriangle size={17} aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {order && (
          <div className="trk-result" aria-live="polite">
            <article className="trk-card">
              <div className="trk-card-head">
                <span className="trk-number" dir="ltr">
                  {order.orderNumber}
                </span>
                <span className={cn("trk-status", statusKeyClass(order.status))}>
                  {order.status === "pending_payment" ? (
                    <Clock3 size={13} aria-hidden="true" />
                  ) : order.status === "paid" || order.status === "refunded" ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={13} aria-hidden="true" />
                  )}
                  {copy.status[order.status]}
                </span>
              </div>

              <div className="trk-meta">
                <div>
                  <span>{copy.createdAt}</span>
                  <strong>{formatDate(order.createdAt, lang)}</strong>
                </div>
                <div>
                  <span>{copy.updatedAt}</span>
                  <strong>{formatDate(order.updatedAt, lang)}</strong>
                </div>
                <div>
                  <span>{copy.total}</span>
                  <strong>{price(order.total)}</strong>
                </div>
              </div>

              {order.status === "pending_payment" && (
                <div className="pg-callout pg-callout--warn">
                  <CreditCard size={17} aria-hidden="true" />
                  <p>{copy.pendingNote}</p>
                </div>
              )}

              <div className="trk-steps">
                <div className="trk-step is-done">
                  <strong>{copy.steps.registered}</strong>
                  {copy.steps.registeredHint}
                </div>
                <div className={cn("trk-step", paid && "is-done")}>
                  <strong>{copy.steps.payment}</strong>
                  {paid ? copy.steps.paymentDone : copy.steps.paymentHint}
                </div>
                <div className="trk-step">
                  <strong>{copy.steps.delivery}</strong>
                  {copy.steps.deliveryHint}
                </div>
              </div>

              <div>
                <h2 className="pg-section-title">
                  <ClipboardList size={16} aria-hidden="true" />
                  {copy.itemsTitle}
                </h2>
                <ul className="trk-items" style={{ marginTop: 10 }}>
                  {order.items.map((item, index) => (
                    <li key={`${item.productName.fa}-${index}`}>
                      <span>
                        {lang === "fa" ? item.productName.fa : item.productName.en} ×{" "}
                        {formatNumber(item.quantity, lang)}
                      </span>
                      <span>{price(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="trk-meta">
                <div>
                  <span>{copy.subtotal}</span>
                  <strong>{price(order.subtotal)}</strong>
                </div>
                <div>
                  <span>{copy.discount}</span>
                  <strong>{price(order.discountTotal)}</strong>
                </div>
                <div>
                  <span>{copy.total}</span>
                  <strong>{price(order.total)}</strong>
                </div>
              </div>

              <div className="pg-callout pg-callout--info">
                <Truck size={17} aria-hidden="true" />
                <div>
                  <p>{copy.accountNote}</p>
                  <Link href="/login?next=/orders" className="pg-link">
                    {copy.loginLink}
                  </Link>
                </div>
              </div>
            </article>
          </div>
        )}

        <div className="pg-card">
          <h3>{copy.whyTitle}</h3>
          <p>{copy.whyText}</p>
          <div className="pg-card-foot">
            <Link href="/orders" className="s-btn s-btn--soft s-btn--sm">
              <ClipboardList size={15} aria-hidden="true" />
              {copy.orders}
            </Link>
            <Link href="/faq" className="s-btn s-btn--ghost s-btn--sm">
              {lang === "fa" ? "سوالات متداول" : "FAQ"}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
