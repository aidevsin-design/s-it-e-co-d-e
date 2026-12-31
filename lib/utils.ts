import type { LocalizedText } from "./types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

let idCounter = 0;
export function uid(prefix = "id"): string {
  idCounter += 1;
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}${random}`;
}

export function pick(text: LocalizedText | null | undefined, lang: "fa" | "en"): string {
  if (!text) return "";
  return (lang === "en" ? text.en : text.fa) || text.fa || text.en || "";
}

export function pickBoth(fa: string, en: string, lang: "fa" | "en"): string {
  return lang === "en" ? en || fa : fa || en;
}

export function formatNumber(value: number, lang: "fa" | "en", maximumFractionDigits = 0): string {
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", {
    maximumFractionDigits,
    minimumFractionDigits: maximumFractionDigits,
  }).format(value);
}

/* ----------------------------- رنگ و کنتراست ----------------------------- */

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

export function normalizeHex(value: string): string | null {
  const v = value.trim();
  if (isHexColor(v)) return v.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toUpperCase();
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex) ?? "#000000";
  return [
    parseInt(clean.slice(1, 3), 16),
    parseInt(clean.slice(3, 5), 16),
    parseInt(clean.slice(5, 7), 16),
  ];
}

function channelLuminance(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

/** بر اساس روشنایی پس‌زمینه، بین متن روشن و تیره بهترین کنتراست را انتخاب می‌کند. */
export function readableOn(background: string, light = "#FFFFFF", dark = "#061713"): string {
  const safeBg = normalizeHex(background) ?? "#000000";
  return contrastRatio(safeBg, light) >= contrastRatio(safeBg, dark) ? light : dark;
}

/** رنگ آمیخته‌شده با سفید/مشکی برای ساخت سایه‌های هاور در JS (در CSS از color-mix استفاده می‌شود). */
export function mixHex(a: string, b: string, weightA: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const out = ca.map((v, i) => Math.round(v * weightA + cb[i] * (1 - weightA)));
  return `#${out.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/**
 * اعتبارسنجی سخت‌گیرانه لینک برای داده‌های ذخیره‌شده (تنظیمات هدر و ...).
 * فقط مسیر نسبی داخلی، anchor، http(s)، mailto و tel مجاز است؛
 * javascript:، data:، vbscript:، file: و آدرس‌های //protocol-relative رد می‌شوند.
 */
export function sanitizeHref(value: unknown, fallback = "#"): string {
  const safeFallback = typeof fallback === "string" && isSafeHrefValue(fallback) ? fallback : "#";
  if (typeof value !== "string") return safeFallback;
  const trimmed = value.trim().slice(0, 500);
  if (!trimmed) return safeFallback;
  return isSafeHrefValue(trimmed) ? trimmed : safeFallback;
}

function isSafeHrefValue(value: string): boolean {
  if (!value || value.length > 500) return false;
  // کاراکترهای کنترلی (از جمله \n و \t) در URL می‌توانند برای دور زدن فیلترها استفاده شوند.
  if (/[\u0000-\u001F\u007F]/.test(value)) return false;

  if (value.startsWith("#") || value.startsWith("?")) return true;

  if (value.startsWith("/")) {
    if (value.startsWith("//") || value.includes("\\")) return false;
    return true;
  }

  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(value);
  if (!schemeMatch) {
    // لینک نسبی بدون اسلش ابتدایی را نمی‌پذیریم تا رفتار مرورگر قابل پیش‌بینی بماند.
    return false;
  }

  const scheme = schemeMatch[1].toLowerCase();
  if (scheme === "http" || scheme === "https") {
    try {
      const url = new URL(value);
      return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
    } catch {
      return false;
    }
  }
  if (scheme === "mailto") {
    // فقط نشانی استاندارد ایمیل بدون query/parameter پذیرفته می‌شود.
    return /^mailto:[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/i.test(value);
  }
  if (scheme === "tel") {
    return /^tel:\+?[0-9٠-٩\-() ]{3,}$/i.test(value);
  }
  return false;
}

export function safeHref(href: string): string {
  return sanitizeHref(href, "#");
}

export function externalLinkProps(href: string): { target?: "_blank"; rel?: string } {
  return /^https?:\/\//i.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
  return typeof value === "object" && value !== null && "then" in value;
}

export function last<T>(items: readonly T[]): T | undefined {
  return items.length ? items[items.length - 1] : undefined;
}

export function randomImage(seed: string, w = 400, h = 300): string {
  let hsh = 0;
  for (let i = 0; i < seed.length; i++) hsh = (hsh * 31 + seed.charCodeAt(i)) | 0;
  const hue1 = Math.abs(hsh) % 360;
  const hue2 = (hue1 + 90) % 360;
  const cx = 120 + Math.abs(hsh % 160);
  const cy = 100 + Math.abs(hsh % 120);
  const r1 = 40 + Math.abs(hsh % 60);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue1} 75% 62%)"/><stop offset="1" stop-color="hsl(${hue2} 75% 42%)"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${cx}" cy="${cy}" r="${r1}" fill="rgba(255,255,255,0.35)"/><circle cx="${cx + w * 0.4}" cy="${cy + h * 0.3}" r="${r1 * 0.6}" fill="rgba(255,255,255,0.22)"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
