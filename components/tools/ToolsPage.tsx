"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bot,
  Image as ImageIcon,
  MessageSquareText,
  Search,
  Sparkles,
  Wand2,
  Workflow,
  AudioLines,
  Eraser,
  ScanSearch,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ToolCategory = "all" | "ai" | "image" | "text" | "site";

type ToolItem = {
  id: string;
  title: string;
  desc: string;
  category: Exclude<ToolCategory, "all">;
  icon: typeof Sparkles;
  href?: string;
  status: "ready" | "soon";
  tag?: string;
};

const CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: "all", label: "همه ابزارها" },
  { id: "ai", label: "هوش مصنوعی" },
  { id: "image", label: "تصویر" },
  { id: "text", label: "متن و محتوا" },
  { id: "site", label: "سایت و سئو" },
];

const TOOLS: ToolItem[] = [
  {
    id: "assistant",
    title: "دستیار هوشمند کُدرا",
    desc: "پرسش و پاسخ، ایده‌پردازی و راهنمایی برای انتخاب محصول و راه‌اندازی.",
    category: "ai",
    icon: Bot,
    status: "soon",
    tag: "به‌زودی",
  },
  {
    id: "tts",
    title: "تبدیل متن به گفتار",
    desc: "تبدیل متن فارسی به صدای طبیعی با API آماده.",
    category: "text",
    icon: AudioLines,
    href: "/products/tts-api",
    status: "ready",
    tag: "آماده",
  },
  {
    id: "seo",
    title: "تحلیل سئو",
    desc: "بررسی رتبه، کلمات کلیدی و فرصت‌های رشد سایت.",
    category: "site",
    icon: ScanSearch,
    href: "/products/seo-api",
    status: "ready",
    tag: "آماده",
  },
  {
    id: "image-gen",
    title: "تولید تصویر",
    desc: "ساخت تصویر از متن برای بنر، محصول و محتوا.",
    category: "image",
    icon: ImageIcon,
    status: "soon",
    tag: "به‌زودی",
  },
  {
    id: "bg-remove",
    title: "حذف پس‌زمینه",
    desc: "حذف سریع پس‌زمینه تصاویر محصول.",
    category: "image",
    icon: Eraser,
    status: "soon",
    tag: "به‌زودی",
  },
  {
    id: "image-upscale",
    title: "ارتقای کیفیت تصویر",
    desc: "افزایش وضوح و بهبود کیفیت تصاویر.",
    category: "image",
    icon: Wand2,
    status: "soon",
    tag: "به‌زودی",
  },
  {
    id: "text-summary",
    title: "خلاصه‌ساز متن",
    desc: "خلاصه کردن متن‌های طولانی به شکل خوانا.",
    category: "text",
    icon: MessageSquareText,
    status: "soon",
    tag: "به‌زودی",
  },
  {
    id: "automation",
    title: "وب‌هوک و اتوماسیون",
    desc: "اتصال سرویس‌ها و خودکارسازی فرایندها.",
    category: "site",
    icon: Workflow,
    href: "/products?cat=automation",
    status: "ready",
    tag: "آماده",
  },
];

const PROMPTS = [
  "یک توضیح کوتاه برای محصولم بنویس",
  "چطور سئوی سایت را بهتر کنم؟",
  "برای فروشگاهم چه رباتی پیشنهاد می‌کنی؟",
  "یک متن تبلیغاتی فارسی بساز",
];

export function ToolsPage() {
  const [active, setActive] = useState<ToolCategory>("all");
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (active !== "all" && tool.category !== active) return false;
      if (!q) return true;
      return tool.title.toLowerCase().includes(q) || tool.desc.toLowerCase().includes(q);
    });
  }, [active, query]);

  return (
    <main className="tl-page" id="main-content">
      <section className="tl-hero">
        <div className="s-container tl-hero-inner">
          <div>
            <p className="tl-eyebrow"><Sparkles size={14} aria-hidden="true" /> ابزارهای کُدرا</p>
            <h1 className="tl-title">ابزارها، همه در یک جا</h1>
            <p className="tl-sub">ابزارهای هوشمند و کاربردی برای ساخت، رشد و خودکارسازی کسب‌وکار دیجیتال شما.</p>
          </div>
          <div className="tl-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی ابزار..."
              aria-label="جستجوی ابزار"
            />
          </div>
        </div>
      </section>

      <section className="s-container tl-layout">
        <aside className="tl-side" aria-label="دسته‌بندی ابزارها">
          <div className="tl-side-card">
            <p className="tl-side-title">دسته‌بندی</p>
            <div className="tl-cats">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={cn("tl-cat", active === cat.id && "is-active")}
                  onClick={() => setActive(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="tl-side-card tl-assistant-card">
            <div className="tl-assistant-head">
              <span className="tl-assistant-icon"><Bot size={18} aria-hidden="true" /></span>
              <div>
                <p className="tl-side-title">دستیار کُدرا</p>
                <p className="tl-assistant-sub">پیش‌نمایش</p>
              </div>
            </div>
            <div className="tl-chat-preview">
              <div className="tl-chat-bubble is-bot">سلام 👋 امروز چطور می‌تونم کمکت کنم؟</div>
              <div className="tl-chat-bubble is-user">برای فروشگاهم چه ابزاری پیشنهاد می‌کنی؟</div>
              <div className="tl-chat-bubble is-bot">بر اساس نیازت می‌تونم ربات فروش، API یا ابزار اتوماسیون پیشنهاد بدم.</div>
            </div>
            <div className="tl-prompts">
              {PROMPTS.map((p) => (
                <span key={p} className="tl-prompt">{p}</span>
              ))}
            </div>
            <p className="tl-assistant-note">اتصال دستیار هوشمند به‌زودی فعال می‌شود.</p>
          </div>
        </aside>

        <div className="tl-main">
          <div className="tl-main-head">
            <h2 className="tl-main-title">
              {CATEGORIES.find((c) => c.id === active)?.label ?? "ابزارها"}
            </h2>
            <span className="tl-count">{items.length} ابزار</span>
          </div>

          <div className="tl-grid">
            {items.map((tool) => {
              const Icon = tool.icon;
              const inner = (
                <>
                  <div className="tl-card-top">
                    <span className="tl-card-icon"><Icon size={20} aria-hidden="true" /></span>
                    <span className={cn("tl-tag", tool.status === "ready" ? "is-ready" : "is-soon")}>{tool.tag}</span>
                  </div>
                  <h3 className="tl-card-title">{tool.title}</h3>
                  <p className="tl-card-desc">{tool.desc}</p>
                  <span className="tl-card-action">
                    {tool.status === "ready" ? "مشاهده ابزار" : "به‌زودی"}
                    <ArrowLeft size={15} className="s-flip-rtl" aria-hidden="true" />
                  </span>
                </>
              );

              return tool.href && tool.status === "ready" ? (
                <Link key={tool.id} href={tool.href} className="tl-card">
                  {inner}
                </Link>
              ) : (
                <article key={tool.id} className="tl-card is-soon" aria-label={tool.title}>
                  {inner}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
