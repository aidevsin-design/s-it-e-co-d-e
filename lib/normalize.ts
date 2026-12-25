import { DEFAULT_HEADER_CONFIG } from "./default-config";
import { ICON_NAMES, type IconName } from "./icons";
import type {
  Appearance,
  AuthConfig,
  BadgeConfig,
  BadgeTone,
  BehaviorConfig,
  CurrencyConfig,
  ElementKey,
  GeneralConfig,
  HeaderConfig,
  HeaderElements,
  Lang,
  LocalizedText,
  NavColumn,
  NavConfig,
  NavItem,
  NavLink,
  PaletteColors,
  ProfileConfig,
  ProfileGroup,
  ProfileItem,
  ProfileItemBadge,
  PromoCard,
  PromoTone,
  SearchConfig,
  TopBarConfig,
  TopBarLink,
  UserRole,
} from "./types";
import { isHexColor, sanitizeHref, uid } from "./utils";

/* -------------------------------------------------------------------------- */
/*                        نرمال‌سازی و اعتبارسنجی داده                         */
/* -------------------------------------------------------------------------- */

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const clone = <T,>(v: T): T => structuredClone(v);

function str(v: unknown, fallback: string, maxLength = 2000): string {
  return typeof v === "string" ? v.slice(0, maxLength) : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function num(v: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

function loc(v: unknown, fallback: LocalizedText): LocalizedText {
  if (!isObj(v)) return clone(fallback);
  return {
    fa: str(v.fa, fallback.fa, 500),
    en: str(v.en, fallback.en, 500),
  };
}

function nullableLoc(v: unknown): LocalizedText | null {
  if (v === null || v === undefined) return null;
  if (!isObj(v)) return null;
  return { fa: str(v.fa, "", 500), en: str(v.en, "", 500) };
}

function iconName(v: unknown, fallback: IconName): IconName {
  return typeof v === "string" && (ICON_NAMES as string[]).includes(v) ? (v as IconName) : fallback;
}

function nullableIcon(v: unknown, fallback: IconName | null): IconName | null {
  if (v === null) return null;
  if (v === undefined) return fallback;
  if (typeof v === "string" && (ICON_NAMES as string[]).includes(v)) return v as IconName;
  return fallback;
}

const BADGE_TONES: BadgeTone[] = ["brand", "accent", "danger", "neutral", "vip"];
function badgeTone(v: unknown, fallback: BadgeTone): BadgeTone {
  return typeof v === "string" && (BADGE_TONES as string[]).includes(v) ? (v as BadgeTone) : fallback;
}

function normBadge(v: unknown, fallback: BadgeConfig = null): BadgeConfig {
  if (v === null) return null;
  if (v === undefined) return fallback ? clone(fallback) : null;
  if (!isObj(v)) return fallback ? clone(fallback) : null;
  const text = loc(v.text, { fa: "", en: "" });
  if (!text.fa.trim() && !text.en.trim()) return null;
  return { text, tone: badgeTone(v.tone, "brand") };
}

/* -------------------------------- Top bar -------------------------------- */

function normTopBarLink(v: unknown): TopBarLink | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, uid("tb"), 80),
    label: loc(v.label, { fa: "لینک جدید", en: "New link" }),
    href: sanitizeHref(v.href, "#"),
    icon: iconName(v.icon, "Link2"),
    visible: bool(v.visible, true),
    badge: normBadge(v.badge),
  };
}

function normTopBar(v: unknown): TopBarConfig {
  const d = DEFAULT_HEADER_CONFIG.topBar;
  const o = isObj(v) ? v : {};
  const phone = isObj(o.phone) ? o.phone : {};
  const email = isObj(o.email) ? o.email : {};
  const note = isObj(o.note) ? o.note : {};
  return {
    visible: bool(o.visible, d.visible),
    hideOnMobile: bool(o.hideOnMobile, d.hideOnMobile),
    phone: {
      visible: bool(phone.visible, d.phone.visible),
      value: str(phone.value, d.phone.value, 80),
      href: sanitizeHref(phone.href, d.phone.href),
      icon: iconName(phone.icon, d.phone.icon),
    },
    email: {
      visible: bool(email.visible, d.email.visible),
      value: str(email.value, d.email.value, 120),
      href: sanitizeHref(email.href, d.email.href),
      icon: iconName(email.icon, d.email.icon),
    },
    note: {
      visible: bool(note.visible, d.note.visible),
      text: loc(note.text, d.note.text),
      icon: iconName(note.icon, d.note.icon),
    },
    links: Array.isArray(o.links)
      ? o.links.map((l) => normTopBarLink(l)).filter((l): l is TopBarLink => l !== null)
      : clone(d.links),
  };
}

/* ------------------------------ Navigation ------------------------------- */

function normNavLink(v: unknown): NavLink | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, uid("lnk"), 80),
    label: loc(v.label, { fa: "آیتم جدید", en: "New item" }),
    href: sanitizeHref(v.href, "#"),
    icon: nullableIcon(v.icon, null),
    description: nullableLoc(v.description),
    badge: normBadge(v.badge),
    visible: bool(v.visible, true),
    children: Array.isArray(v.children)
      ? v.children.map((c) => normNavLink(c)).filter((c): c is NavLink => c !== null)
      : [],
  };
}

function normColumn(v: unknown): NavColumn | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, uid("col"), 80),
    title: loc(v.title, { fa: "گروه جدید", en: "New group" }),
    icon: nullableIcon(v.icon, "Layers"),
    visible: bool(v.visible, true),
    links: Array.isArray(v.links)
      ? v.links.map((l) => normNavLink(l)).filter((l): l is NavLink => l !== null)
      : [],
  };
}

const PROMO_TONES: PromoTone[] = ["ink", "brand", "accent"];

function normPromo(v: unknown): PromoCard | null {
  if (v === null || v === undefined) return null;
  if (!isObj(v)) return null;
  const d = DEFAULT_HEADER_CONFIG.nav.items.find((i) => i.promo)?.promo;
  return {
    enabled: bool(v.enabled, true),
    eyebrow: nullableLoc(v.eyebrow),
    title: loc(v.title, d?.title ?? { fa: "پیشنهاد ویژه", en: "Featured offer" }),
    description: nullableLoc(v.description),
    ctaLabel: loc(v.ctaLabel, d?.ctaLabel ?? { fa: "مشاهده", en: "View" }),
    href: sanitizeHref(v.href, "/products"),
    icon: iconName(v.icon, "Sparkles"),
    tone: typeof v.tone === "string" && (PROMO_TONES as string[]).includes(v.tone) ? (v.tone as PromoTone) : "ink",
  };
}

const NAV_TYPES = ["link", "mega", "dropdown"];

function normNavItem(v: unknown): NavItem | null {
  if (!isObj(v)) return null;
  const type = typeof v.type === "string" && NAV_TYPES.includes(v.type) ? (v.type as NavItem["type"]) : "link";
  return {
    id: str(v.id, uid("nav"), 80),
    label: loc(v.label, { fa: "آیتم جدید", en: "New item" }),
    href: sanitizeHref(v.href, "/"),
    icon: nullableIcon(v.icon, null),
    visible: bool(v.visible, true),
    highlight: bool(v.highlight, false),
    badge: normBadge(v.badge),
    type,
    columns: Array.isArray(v.columns)
      ? v.columns.map((c) => normColumn(c)).filter((c): c is NavColumn => c !== null)
      : [],
    promo: normPromo(v.promo),
    footerLinks: Array.isArray(v.footerLinks)
      ? v.footerLinks.map((l) => normNavLink(l)).filter((l): l is NavLink => l !== null)
      : [],
  };
}

function normNav(v: unknown): NavConfig {
  const d = DEFAULT_HEADER_CONFIG.nav;
  const o = isObj(v) ? v : {};
  const cta = isObj(o.cta) ? o.cta : {};
  return {
    items: Array.isArray(o.items) ? o.items.map((i) => normNavItem(i)).filter((i): i is NavItem => i !== null) : clone(d.items),
    cta: {
      enabled: bool(cta.enabled, d.cta.enabled),
      label: loc(cta.label, d.cta.label),
      href: sanitizeHref(cta.href, d.cta.href),
      icon: iconName(cta.icon, d.cta.icon),
    },
  };
}

/* ------------------------------- Search/Auth ------------------------------ */

function normSearch(v: unknown): SearchConfig {
  const d = DEFAULT_HEADER_CONFIG.search;
  const o = isObj(v) ? v : {};
  return {
    placeholder: loc(o.placeholder, d.placeholder),
    suggestionsEnabled: bool(o.suggestionsEnabled, d.suggestionsEnabled),
    showTrending: bool(o.showTrending, d.showTrending),
    recentEnabled: bool(o.recentEnabled, d.recentEnabled),
    showCategories: bool(o.showCategories, d.showCategories),
    maxResults: Math.round(num(o.maxResults, d.maxResults, 2, 10)),
    trending: Array.isArray(o.trending)
      ? o.trending.map((t, i) => loc(t, { fa: `جستجوی ${i + 1}`, en: `Search ${i + 1}` }))
      : clone(d.trending),
  };
}

function normAuth(v: unknown): AuthConfig {
  const d = DEFAULT_HEADER_CONFIG.auth;
  const o = isObj(v) ? v : {};
  return {
    loginLabel: loc(o.loginLabel, d.loginLabel),
    signupLabel: loc(o.signupLabel, d.signupLabel),
    loginIcon: iconName(o.loginIcon, d.loginIcon),
    signupIcon: iconName(o.signupIcon, d.signupIcon),
  };
}

/* ------------------------------ Profile menu ----------------------------- */

const BADGE_TYPES = ["none", "notifications", "cart", "wishlist", "text"];
const ROLES: UserRole[] = ["buyer", "seller", "vip", "admin"];

function normProfileBadge(v: unknown): ProfileItemBadge {
  if (!isObj(v)) return { type: "none", text: null, tone: "neutral" };
  const type = typeof v.type === "string" && BADGE_TYPES.includes(v.type) ? (v.type as ProfileItemBadge["type"]) : "none";
  return {
    type,
    text: nullableLoc(v.text),
    tone: badgeTone(v.tone, "accent"),
  };
}

function normProfileItem(v: unknown): ProfileItem | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, uid("pf"), 80),
    label: loc(v.label, { fa: "آیتم جدید", en: "New item" }),
    href: sanitizeHref(v.href, "#"),
    icon: iconName(v.icon, "CircleUserRound"),
    description: nullableLoc(v.description),
    visible: bool(v.visible, true),
    badge: normProfileBadge(v.badge),
    roles: Array.isArray(v.roles) ? v.roles.filter((r): r is UserRole => typeof r === "string" && (ROLES as string[]).includes(r)) : [],
  };
}

function normProfileGroup(v: unknown): ProfileGroup | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, uid("grp"), 80),
    title: loc(v.title, { fa: "گروه جدید", en: "New group" }),
    icon: nullableIcon(v.icon, "LayoutDashboard"),
    visible: bool(v.visible, true),
    tone: v.tone === "management" ? "management" : "default",
    items: Array.isArray(v.items)
      ? v.items.map((i) => normProfileItem(i)).filter((i): i is ProfileItem => i !== null)
      : [],
  };
}

function normProfile(v: unknown): ProfileConfig {
  const d = DEFAULT_HEADER_CONFIG.profile;
  const o = isObj(v) ? v : {};
  const logout = isObj(o.logout) ? o.logout : {};
  return {
    showAccountHeader: bool(o.showAccountHeader, d.showAccountHeader),
    showLevelBadge: bool(o.showLevelBadge, d.showLevelBadge),
    showWalletSummary: bool(o.showWalletSummary, d.showWalletSummary),
    groups: Array.isArray(o.groups) ? o.groups.map((g) => normProfileGroup(g)).filter((g): g is ProfileGroup => g !== null) : clone(d.groups),
    logout: {
      enabled: bool(logout.enabled, d.logout.enabled),
      label: loc(logout.label, d.logout.label),
      confirmTitle: loc(logout.confirmTitle, d.logout.confirmTitle),
      confirmText: loc(logout.confirmText, d.logout.confirmText),
    },
  };
}

/* ------------------------------ Elements/theme --------------------------- */

const ELEMENT_KEYS: ElementKey[] = [
  "search",
  "cart",
  "wishlist",
  "notifications",
  "themeToggle",
  "languageSwitcher",
  "currencySwitcher",
  "authButtons",
  "profileMenu",
];

function normElements(v: unknown): HeaderElements {
  const d = DEFAULT_HEADER_CONFIG.elements;
  const o = isObj(v) ? v : {};
  const out = {} as HeaderElements;
  for (const key of ELEMENT_KEYS) out[key] = bool(o[key], d[key]);
  return out;
}

function hexOr(v: unknown, fallback: string): string {
  return typeof v === "string" && isHexColor(v) ? v.toUpperCase() : fallback;
}

function normPalette(v: unknown, fallback: PaletteColors): PaletteColors {
  const o = isObj(v) ? v : {};
  return {
    brand: hexOr(o.brand, fallback.brand),
    accent: hexOr(o.accent, fallback.accent),
    headerBg: hexOr(o.headerBg, fallback.headerBg),
    pageBg: hexOr(o.pageBg, fallback.pageBg),
  };
}

function normAppearance(v: unknown): Appearance {
  const d = DEFAULT_HEADER_CONFIG.appearance;
  const o = isObj(v) ? v : {};
  const topbar = isObj(o.topbar) ? o.topbar : {};
  return {
    preset: str(o.preset, d.preset, 40),
    radius: o.radius === "crisp" ? "crisp" : "soft",
    light: normPalette(o.light, d.light),
    dark: normPalette(o.dark, d.dark),
    topbar: {
      bg: hexOr(topbar.bg, d.topbar.bg),
      text: hexOr(topbar.text, d.topbar.text),
    },
  };
}

/* ------------------------------ Behavior/currency ------------------------ */

function normCurrency(v: unknown): CurrencyConfig | null {
  if (!isObj(v)) return null;
  const code = str(v.code, "", 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) return null;
  const rate = num(v.rate, 1, 0.0000001, 1_000_000);
  return {
    code,
    label: loc(v.label, { fa: code, en: code }),
    symbol: loc(v.symbol, { fa: code, en: code }),
    rate: rate > 0 ? rate : 1,
    enabled: bool(v.enabled, true),
  };
}

function normBehavior(v: unknown, currencies: CurrencyConfig[]): BehaviorConfig {
  const d = DEFAULT_HEADER_CONFIG.behavior;
  const o = isObj(v) ? v : {};
  const mobile = isObj(o.mobile) ? o.mobile : {};
  const theme = o.defaultTheme === "dark" || o.defaultTheme === "system" || o.defaultTheme === "light" ? o.defaultTheme : d.defaultTheme;
  const lang: Lang = o.defaultLanguage === "en" ? "en" : "fa";
  const requestedCurrency = str(o.defaultCurrency, d.defaultCurrency, 12).toUpperCase();
  const defaultCurrency = currencies.some((c) => c.code === requestedCurrency)
    ? requestedCurrency
    : currencies.find((c) => c.enabled)?.code ?? currencies[0]?.code ?? "IRT";
  return {
    sticky: bool(o.sticky, d.sticky),
    compactOnScroll: bool(o.compactOnScroll, d.compactOnScroll),
    shadowOnScroll: bool(o.shadowOnScroll, d.shadowOnScroll),
    defaultTheme: theme,
    defaultLanguage: lang,
    defaultCurrency,
    mobile: {
      showSearch: bool(mobile.showSearch, d.mobile.showSearch),
      showCart: bool(mobile.showCart, d.mobile.showCart),
      showProfile: bool(mobile.showProfile, d.mobile.showProfile),
      showWishlist: bool(mobile.showWishlist, d.mobile.showWishlist),
    },
  };
}

/* --------------------------------- Header -------------------------------- */

export function normalizeHeaderConfig(input: unknown): HeaderConfig {
  const d = DEFAULT_HEADER_CONFIG;
  const o = isObj(input) ? input : {};
  const general = isObj(o.general) ? o.general : {};
  const meta = isObj(o.meta) ? o.meta : {};

  const rawCurrencies = Array.isArray(o.currencies)
    ? o.currencies.map((c) => normCurrency(c)).filter((c): c is CurrencyConfig => c !== null)
    : [];
  const seen = new Set<string>();
  let currencies = rawCurrencies.filter((c) => {
    if (seen.has(c.code)) return false;
    seen.add(c.code);
    return true;
  });
  if (currencies.length === 0) currencies = clone(d.currencies);
  if (!currencies.some((c) => c.enabled)) currencies[0].enabled = true;

  const gen: GeneralConfig = {
    brandName: loc(general.brandName, d.general.brandName),
    brandTagline: loc(general.brandTagline, d.general.brandTagline),
    homeHref: sanitizeHref(general.homeHref, d.general.homeHref),
  };

  return {
    version: 1,
    meta: {
      updatedAt: typeof meta.updatedAt === "string" ? meta.updatedAt : null,
      name: str(meta.name, d.meta.name, 120),
    },
    general: gen,
    topBar: normTopBar(o.topBar),
    nav: normNav(o.nav),
    search: normSearch(o.search),
    auth: normAuth(o.auth),
    profile: normProfile(o.profile),
    elements: normElements(o.elements),
    appearance: normAppearance(o.appearance),
    behavior: normBehavior(o.behavior, currencies),
    currencies,
  };
}
