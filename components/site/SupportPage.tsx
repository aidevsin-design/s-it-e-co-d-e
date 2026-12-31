"use client";

import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CircleHelp,
  ClipboardList,
  Clock3,
  Headphones,
  Mail,
  PackageSearch,
  Phone,
  ShieldCheck,
  Store,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreContext";
import { pick } from "@/lib/utils";

export function SupportPage() {
  const { config, lang } = useStore();
  const fa = lang === "fa";
  const phone = config.topBar.phone;
  const email = config.topBar.email;
  const note = config.topBar.note;

  const links = [
    {
      href: "/faq",
      icon: CircleHelp,
      title: fa ? "پرسش‌های متداول" : "FAQ",
      text: fa
        ? "پاسخ سریع پرسش‌های رایج درباره خرید، پرداخت، تحویل و ابزارها."
        : "Quick answers about orders, payment, delivery and tools.",
    },
    {
      href: "/order-tracking",
      icon: PackageSearch,
      title: fa ? "پیگیری سفارش" : "Order tracking",
      text: fa
        ? "وضعیت سفارش را با شماره سفارش و ایمیل یا موبایل ثبت‌شده ببینید."
        : "Check an order with its number and the email or mobile used.",
    },
    {
      href: "/orders",
      icon: ClipboardList,
      title: fa ? "سفارش‌های من" : "My orders",
      text: fa
        ? "پس از ورود، سفارش‌ها، صورتحساب و موارد تحویل را ببینید."
        : "After signing in, view orders, invoices and deliverables.",
    },
    {
      href: "/sellers",
      icon: Store,
      title: fa ? "فروشندگان" : "Sellers",
      text: fa
        ? "راهنمای فروشندگی و ثبت درخواست برای انتشار محصولات."
        : "Seller information and application for publishing products.",
    },
    {
      href: "/docs",
      icon: BookOpen,
      title: fa ? "مستندات" : "Docs",
      text: fa
        ? "راهنمای APIها، وضعیت پرداخت و نکات فنی فروشگاه."
        : "API guides, payment status and technical notes.",
    },
  ];

  return (
    <main className="pg-main" id="main-content">
      <section className="pg-hero">
        <div className="s-container">
          <span className="s-eyebrow">
            <Headphones size={14} aria-hidden="true" />
            {fa ? "پشتیبانی کُدرا" : "Kodra support"}
          </span>
          <h1 className="pg-title">{fa ? "پشتیبانی و راهنمای سریع" : "Support & quick help"}</h1>
          <p className="pg-lead">
            {fa
              ? "اگر درباره سفارش، پرداخت، محصولات یا ابزارها پرسشی دارید، از راه‌های تماس زیر با ما در ارتباط باشید یا پاسخ را در صفحات راهنما پیدا کنید."
              : "For questions about orders, payment, products or tools, reach us through the channels below or find answers in the help pages."}
          </p>
        </div>
      </section>

      <div className="s-container pg-section">
        <section className="pg-grid" aria-label={fa ? "راه‌های تماس" : "Contact channels"}>
          {phone?.visible && phone.value && (
            <article className="pg-card">
              <span className="pg-card-icon" aria-hidden="true">
                <Phone size={19} />
              </span>
              <h3>{fa ? "تماس تلفنی" : "Phone support"}</h3>
              <p>
                <a href={phone.href} dir="ltr" className="pg-link" style={{ unicodeBidi: "isolate" }}>
                  {phone.value}
                </a>
              </p>
              <p>
                {fa
                  ? "برای پیگیری سریع‌تر، شماره سفارش را آماده داشته باشید."
                  : "Have your order number ready for faster help."}
              </p>
            </article>
          )}

          {email?.visible && email.value && (
            <article className="pg-card">
              <span className="pg-card-icon" aria-hidden="true">
                <Mail size={19} />
              </span>
              <h3>{fa ? "ایمیل پشتیبانی" : "Support email"}</h3>
              <p>
                <a href={email.href} dir="ltr" className="pg-link" style={{ unicodeBidi: "isolate" }}>
                  {email.value}
                </a>
              </p>
              <p>
                {fa
                  ? "توضیح کامل مسئله، نام کاربری و شماره سفارش (در صورت وجود) را بنویسید."
                  : "Include a clear description, your account name and order number if any."}
              </p>
            </article>
          )}

          <article className="pg-card">
            <span className="pg-card-icon" aria-hidden="true">
              <Clock3 size={19} />
            </span>
            <h3>{fa ? "ساعات پاسخ‌گویی" : "Support hours"}</h3>
            <p>{pick(note.text, lang)}</p>
            <p>
              {fa
                ? "پیام‌های خارج از ساعات کاری در اولین فرصت کاری بررسی می‌شوند."
                : "Messages sent outside support hours are handled on the next working day."}
            </p>
          </article>
        </section>

        <div className="pg-callout pg-callout--warn">
          <AlertTriangle size={17} aria-hidden="true" />
          <div>
            <strong>{fa ? "پرداخت آنلاین هنوز فعال نیست" : "Online payment is not enabled yet"}</strong>
            <p>
              {fa
                ? "در حال حاضر درگاه پرداخت غیرفعال است و سفارش‌ها در وضعیت «در انتظار پرداخت» ثبت می‌شوند؛ هیچ مبلغی کسر نمی‌شود. برای لغو سفارش ثبت‌شده، از صفحه همان سفارش در «سفارش‌های من» استفاده کنید."
                : "The payment gateway is disabled and orders are recorded as awaiting payment; no money is charged. To cancel a placed order, open it from “My orders”."}
            </p>
          </div>
        </div>

        <section className="pg-section" aria-labelledby="support-links">
          <div className="pg-section-head">
            <div>
              <h2 className="pg-section-title" id="support-links">
                <ShieldCheck size={16} aria-hidden="true" />
                {fa ? "راهنماهای سریع" : "Quick guides"}
              </h2>
              <p className="pg-section-sub">
                {fa
                  ? "بیشتر پرسش‌ها در این صفحه‌ها پاسخ داده شده‌اند."
                  : "Most questions are answered on these pages."}
              </p>
            </div>
          </div>
          <div className="pg-grid">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="pg-card">
                  <span className="pg-card-icon" aria-hidden="true">
                    <Icon size={19} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <span className="pg-card-foot">{fa ? "مشاهده صفحه" : "Open page"}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="pg-callout">
          <ShieldCheck size={17} aria-hidden="true" />
          <div>
            <strong>{fa ? "درباره تیکت آنلاین" : "About online tickets"}</strong>
            <p>
              {fa
                ? "سیستم تیکت آنلاین هنوز راه‌اندازی نشده است؛ در این مرحله از راه‌های تماس بالا (تلفن و ایمیل) استفاده کنید. هیچ فرم تیکتی که پیام را جایی ذخیره نکند نمایش داده نمی‌شود."
                : "The online ticket system is not set up yet; please use the phone and email channels above. We do not show a ticket form that would silently drop your message."}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
