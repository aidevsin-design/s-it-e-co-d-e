import type { Appearance, PaletteColors } from "./types";
import { normalizeHex, readableOn, contrastRatio } from "./utils";

export type AppearancePreset = {
  id: string;
  name: { fa: string; en: string };
  hint: { fa: string; en: string };
  swatches: [string, string, string];
  appearance: Appearance;
};

/** پالت‌های آماده؛ ادمین می‌تواند هر رنگ را به‌صورت دستی هم تغییر دهد. */
export const APPEARANCE_PRESETS: AppearancePreset[] = [
  {
    id: "emerald",
    name: { fa: "زمرد کدرا", en: "Kodra Emerald" },
    hint: { fa: "سبز آرام + apricot گرم", en: "Calm emerald with warm apricot" },
    swatches: ["#0F8A6C", "#FFB454", "#0A1D18"],
    appearance: {
      preset: "emerald",
      radius: "soft",
      light: { brand: "#0F8A6C", accent: "#FFB454", headerBg: "#FCFDFB", pageBg: "#F3F5F0" },
      dark: { brand: "#44C7A4", accent: "#FFC46B", headerBg: "#0D1916", pageBg: "#08110F" },
      topbar: { bg: "#0A1D18", text: "#D9E8E1" },
    },
  },
  {
    id: "ocean",
    name: { fa: "اقیانوس", en: "Ocean" },
    hint: { fa: "آبی مطمئن + نارنجی مرجانی", en: "Confident blue with coral" },
    swatches: ["#1F6FEB", "#FF8A4C", "#0A1A2E"],
    appearance: {
      preset: "ocean",
      radius: "soft",
      light: { brand: "#1F6FEB", accent: "#FF8A4C", headerBg: "#FCFDFF", pageBg: "#F1F5FB" },
      dark: { brand: "#6AA8FF", accent: "#FFA36B", headerBg: "#0D1724", pageBg: "#08101B" },
      topbar: { bg: "#0A1A2E", text: "#DCE8F7" },
    },
  },
  {
    id: "saffron",
    name: { fa: "زعفران", en: "Saffron" },
    hint: { fa: "نارنجی خاکی + سبزآبی", en: "Earthy saffron with teal" },
    swatches: ["#B4541B", "#0E8C7F", "#21160E"],
    appearance: {
      preset: "saffron",
      radius: "soft",
      light: { brand: "#B4541B", accent: "#0E8C7F", headerBg: "#FFFDF9", pageBg: "#F7F3EC" },
      dark: { brand: "#F0A060", accent: "#47C7B8", headerBg: "#1B1511", pageBg: "#120E0B" },
      topbar: { bg: "#21160E", text: "#F2E4D5" },
    },
  },
  {
    id: "ruby",
    name: { fa: "یاقوت", en: "Ruby" },
    hint: { fa: "سرخ یاقوتی + طلایی", en: "Ruby red with soft gold" },
    swatches: ["#B8325A", "#E9A23B", "#241017"],
    appearance: {
      preset: "ruby",
      radius: "soft",
      light: { brand: "#B8325A", accent: "#E9A23B", headerBg: "#FFFCFC", pageBg: "#F8F2F3" },
      dark: { brand: "#F17898", accent: "#F4BC63", headerBg: "#1B1115", pageBg: "#120B0E" },
      topbar: { bg: "#241017", text: "#F6DFE6" },
    },
  },
  {
    id: "violet",
    name: { fa: "بنفش", en: "Violet" },
    hint: { fa: "بنفش مدرن + فیروزه‌ای", en: "Modern violet with cyan" },
    swatches: ["#6D4DE3", "#22B8CF", "#17132A"],
    appearance: {
      preset: "violet",
      radius: "soft",
      light: { brand: "#6D4DE3", accent: "#22B8CF", headerBg: "#FCFBFF", pageBg: "#F4F3FA" },
      dark: { brand: "#9A84F5", accent: "#4DD8EA", headerBg: "#151226", pageBg: "#0D0B18" },
      topbar: { bg: "#17132A", text: "#E4E0F5" },
    },
  },
  {
    id: "graphite",
    name: { fa: "گرافیت", en: "Graphite" },
    hint: { fa: "خنثی حرفه‌ای + لیمویی", en: "Pro graphite with lime" },
    swatches: ["#2F6B5E", "#C7D94A", "#141A19"],
    appearance: {
      preset: "graphite",
      radius: "crisp",
      light: { brand: "#2F6B5E", accent: "#C7D94A", headerBg: "#FCFDFC", pageBg: "#F3F5F4" },
      dark: { brand: "#67B39F", accent: "#D7E86A", headerBg: "#141A19", pageBg: "#0C1110" },
      topbar: { bg: "#141A19", text: "#DEE7E4" },
    },
  },
];

export function getPreset(id: string): AppearancePreset | undefined {
  return APPEARANCE_PRESETS.find((p) => p.id === id);
}

export function paletteColors(appearance: Appearance, mode: "light" | "dark"): PaletteColors {
  return appearance[mode];
}

function safe(hex: string, fallback: string): string {
  return normalizeHex(hex) ?? fallback;
}

/**
 * توکن‌های پویا (رنگ برند، اکسنت، پس‌زمینه هدر/صفحه، نوار بالا، شعاع گوشه‌ها)
 * را به‌صورت CSS Variables تولید می‌کند. بقیه توکن‌ها در storefront.css ثابت‌اند.
 */
export function buildThemeCss(appearance: Appearance): string {
  const l = appearance.light;
  const d = appearance.dark;
  const topBg = safe(appearance.topbar.bg, "#0A1D18");
  const topText = safe(appearance.topbar.text, "#D9E8E1");

  const radiusCard = appearance.radius === "crisp" ? "0.625rem" : "1.125rem";
  const radiusControl = appearance.radius === "crisp" ? "0.375rem" : "0.75rem";
  const radiusSmall = appearance.radius === "crisp" ? "0.25rem" : "0.5rem";

  const lightBrand = safe(l.brand, "#0F8A6C");
  const lightAccent = safe(l.accent, "#FFB454");
  const lightHeader = safe(l.headerBg, "#FCFDFB");
  const lightPage = safe(l.pageBg, "#F3F5F0");

  const darkBrand = safe(d.brand, "#44C7A4");
  const darkAccent = safe(d.accent, "#FFC46B");
  const darkHeader = safe(d.headerBg, "#0D1916");
  const darkPage = safe(d.pageBg, "#08110F");

  return `
:root {
  --s-brand: ${lightBrand};
  --s-brand-strong: color-mix(in srgb, ${lightBrand} 84%, #000);
  --s-brand-soft: color-mix(in srgb, ${lightBrand} 10%, ${lightHeader});
  --s-brand-tint: color-mix(in srgb, ${lightBrand} 20%, ${lightHeader});
  --s-on-brand: ${readableOn(lightBrand)};
  --s-accent: ${lightAccent};
  --s-on-accent: ${readableOn(lightAccent)};
  --s-accent-soft: color-mix(in srgb, ${lightAccent} 24%, ${lightHeader});
  --s-header-bg: ${lightHeader};
  --s-page-bg: ${lightPage};
  --s-topbar-bg: ${topBg};
  --s-topbar-text: ${topText};
  --s-radius-card: ${radiusCard};
  --s-radius-control: ${radiusControl};
  --s-radius-small: ${radiusSmall};
}
[data-theme="dark"] {
  --s-brand: ${darkBrand};
  --s-brand-strong: color-mix(in srgb, ${darkBrand} 80%, #fff);
  --s-brand-soft: color-mix(in srgb, ${darkBrand} 15%, ${darkHeader});
  --s-brand-tint: color-mix(in srgb, ${darkBrand} 26%, ${darkHeader});
  --s-on-brand: ${readableOn(darkBrand)};
  --s-accent: ${darkAccent};
  --s-on-accent: ${readableOn(darkAccent)};
  --s-accent-soft: color-mix(in srgb, ${darkAccent} 20%, ${darkHeader});
  --s-header-bg: ${darkHeader};
  --s-page-bg: ${darkPage};
}
`.trim();
}

export type ContrastVerdict = {
  ratio: number;
  level: "AAA" | "AA" | "AA Large" | "Fail";
};

export function verdict(ratio: number): ContrastVerdict {
  let level: ContrastVerdict["level"] = "Fail";
  if (ratio >= 7) level = "AAA";
  else if (ratio >= 4.5) level = "AA";
  else if (ratio >= 3) level = "AA Large";
  return { ratio: Math.round(ratio * 100) / 100, level };
}

export function brandContrastInfo(hex: string) {
  const bg = normalizeHex(hex) ?? "#000000";
  const on = readableOn(bg);
  const ratio = contrastRatio(bg, on);
  return { on, ...verdict(ratio) };
}

export function textContrastOn(bg: string, text: string) {
  const b = normalizeHex(bg) ?? "#000000";
  const t = normalizeHex(text) ?? "#FFFFFF";
  return { ratio: contrastRatio(b, t), level: verdict(contrastRatio(b, t)).level };
}
