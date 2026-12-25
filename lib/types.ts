import type { IconName } from "./icons";

export type Lang = "fa" | "en";
export type ThemeMode = "light" | "dark";
export type Direction = "rtl" | "ltr";

/** هر متن قابل ویرایش در پنل ادمین دو نسخه دارد تا سوییچ زبان واقعی باشد. */
export type LocalizedText = {
  fa: string;
  en: string;
};

export type BadgeTone = "brand" | "accent" | "danger" | "neutral" | "vip";

export type BadgeConfig = {
  text: LocalizedText;
  tone: BadgeTone;
} | null;

export type UserRole = "buyer" | "seller" | "vip" | "admin";
export type UserLevel = "basic" | "pro" | "vip";
export type PreviewUserKey = "guest" | "buyer" | "vip" | "admin";

/** شکل کاربر در سراسر رابط؛ داده واقعی آن از پایگاه‌داده می‌آید. */
export type User = {
  id: string;
  key: string;
  name: LocalizedText;
  initials: LocalizedText;
  email: string;
  phone: string;
  roles: UserRole[];
  level: UserLevel;
  wallet: number;
  monthlyIncome: number;
  points: number;
  rank: LocalizedText;
  ordersCount: number;
  avatarTone: "brand" | "amber" | "ink";
};

/* -------------------------------------------------------------------------- */
/*                                   Top bar                                  */
/* -------------------------------------------------------------------------- */

export type TopBarLink = {
  id: string;
  label: LocalizedText;
  href: string;
  icon: IconName;
  visible: boolean;
  badge?: BadgeConfig;
};

export type TopBarConfig = {
  visible: boolean;
  hideOnMobile: boolean;
  phone: {
    visible: boolean;
    value: string;
    href: string;
    icon: IconName;
  };
  email: {
    visible: boolean;
    value: string;
    href: string;
    icon: IconName;
  };
  note: {
    visible: boolean;
    text: LocalizedText;
    icon: IconName;
  };
  links: TopBarLink[];
};

/* -------------------------------------------------------------------------- */
/*                              Main navigation                               */
/* -------------------------------------------------------------------------- */

/** لینک منو؛ اگر children داشته باشد، سطح سوم منو را می‌سازد. */
export type NavLink = {
  id: string;
  label: LocalizedText;
  href: string;
  icon?: IconName | null;
  description?: LocalizedText | null;
  badge?: BadgeConfig;
  visible: boolean;
  children?: NavLink[];
};

/** ستون‌های مگا منو (سطح دوم) که هرکدام مجموعه‌ای از لینک‌ها را دارند. */
export type NavColumn = {
  id: string;
  title: LocalizedText;
  icon?: IconName | null;
  visible: boolean;
  links: NavLink[];
};

export type PromoTone = "ink" | "brand" | "accent";

export type PromoCard = {
  enabled: boolean;
  eyebrow?: LocalizedText | null;
  title: LocalizedText;
  description?: LocalizedText | null;
  ctaLabel: LocalizedText;
  href: string;
  icon: IconName;
  tone: PromoTone;
};

export type NavItemType = "link" | "mega" | "dropdown";

export type NavItem = {
  id: string;
  label: LocalizedText;
  href: string;
  icon?: IconName | null;
  visible: boolean;
  highlight?: boolean;
  badge?: BadgeConfig;
  type: NavItemType;
  /** برای mega: همه ستون‌ها؛ برای dropdown: فقط ستون اول به‌عنوان لیست لینک‌ها. */
  columns: NavColumn[];
  promo?: PromoCard | null;
  footerLinks?: NavLink[];
};

export type NavConfig = {
  items: NavItem[];
  cta: {
    enabled: boolean;
    label: LocalizedText;
    href: string;
    icon: IconName;
  };
};

/* -------------------------------------------------------------------------- */
/*                            Search & auth config                            */
/* -------------------------------------------------------------------------- */

export type SearchConfig = {
  placeholder: LocalizedText;
  suggestionsEnabled: boolean;
  showTrending: boolean;
  recentEnabled: boolean;
  showCategories: boolean;
  maxResults: number;
  trending: LocalizedText[];
};

export type AuthConfig = {
  loginLabel: LocalizedText;
  signupLabel: LocalizedText;
  loginIcon: IconName;
  signupIcon: IconName;
};

/* -------------------------------------------------------------------------- */
/*                               Profile menu                                 */
/* -------------------------------------------------------------------------- */

export type ProfileBadgeType = "none" | "notifications" | "cart" | "wishlist" | "text";

export type ProfileItemBadge = {
  type: ProfileBadgeType;
  text?: LocalizedText | null;
  tone?: BadgeTone;
};

export type ProfileItem = {
  id: string;
  label: LocalizedText;
  href: string;
  icon: IconName;
  description?: LocalizedText | null;
  visible: boolean;
  badge: ProfileItemBadge;
  /** خالی = همه کاربران واردشده؛ در غیر این صورت حداقل یکی از نقش‌ها لازم است. */
  roles: UserRole[];
};

export type ProfileGroupTone = "default" | "management";

export type ProfileGroup = {
  id: string;
  title: LocalizedText;
  icon?: IconName | null;
  visible: boolean;
  tone: ProfileGroupTone;
  items: ProfileItem[];
};

export type ProfileConfig = {
  showAccountHeader: boolean;
  showLevelBadge: boolean;
  showWalletSummary: boolean;
  groups: ProfileGroup[];
  logout: {
    enabled: boolean;
    label: LocalizedText;
    confirmTitle: LocalizedText;
    confirmText: LocalizedText;
  };
};

/* -------------------------------------------------------------------------- */
/*                           Elements & appearance                            */
/* -------------------------------------------------------------------------- */

export type ElementKey =
  | "search"
  | "cart"
  | "wishlist"
  | "notifications"
  | "themeToggle"
  | "languageSwitcher"
  | "currencySwitcher"
  | "authButtons"
  | "profileMenu";

export type HeaderElements = Record<ElementKey, boolean>;

export type PaletteColors = {
  brand: string;
  accent: string;
  headerBg: string;
  pageBg: string;
};

export type Appearance = {
  preset: string;
  radius: "soft" | "crisp";
  light: PaletteColors;
  dark: PaletteColors;
  topbar: {
    bg: string;
    text: string;
  };
};

/* -------------------------------------------------------------------------- */
/*                           Behavior & currencies                            */
/* -------------------------------------------------------------------------- */

export type CurrencyConfig = {
  code: string;
  label: LocalizedText;
  symbol: LocalizedText;
  /** ضریب تبدیل نسبت به تومان؛ مثلاً ریال = ۱۰ */
  rate: number;
  enabled: boolean;
};

export type BehaviorConfig = {
  sticky: boolean;
  compactOnScroll: boolean;
  shadowOnScroll: boolean;
  defaultTheme: "light" | "dark" | "system";
  defaultLanguage: Lang;
  defaultCurrency: string;
  mobile: {
    showSearch: boolean;
    showCart: boolean;
    showProfile: boolean;
    showWishlist: boolean;
  };
};

export type GeneralConfig = {
  brandName: LocalizedText;
  brandTagline: LocalizedText;
  homeHref: string;
};

/** قرارداد کامل هدر؛ هم توسط فروشگاه و هم پنل ادمین و هم پیش‌نمایش استفاده می‌شود. */
export type HeaderConfig = {
  version: number;
  meta: {
    updatedAt: string | null;
    name: string;
  };
  general: GeneralConfig;
  topBar: TopBarConfig;
  nav: NavConfig;
  search: SearchConfig;
  auth: AuthConfig;
  profile: ProfileConfig;
  elements: HeaderElements;
  appearance: Appearance;
  behavior: BehaviorConfig;
  currencies: CurrencyConfig[];
};

export type SaveConfigResponse = {
  ok: true;
  config: HeaderConfig;
};

export type ApiError = {
  ok: false;
  error: string;
};

export type OrderStatus = "pending_payment" | "paid" | "cancelled" | "failed" | "refunded";

export type OrderItem = {
  id: string;
  orderId: string;
  productId: string | null;
  productName: LocalizedText;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  delivery: string[];
};

export type Order = {
  id: string;
  /** شماره پیگیری خوانا برای مشتری و پشتیبانی (مثلاً KD-001001). */
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  currency: string;
  subtotal: number;
  discountTotal: number;
  total: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
};

export type OrderCustomer = {
  id: string;
  name: LocalizedText;
  email: string;
  phone: string;
};

/** سفارش با اطلاعات مشتری برای فهرست مدیریتی (فقط API ادمین). */
export type AdminOrder = Order & {
  customer: OrderCustomer;
};

export type PaymentIntentStatus = "pending" | "paid" | "failed" | "cancelled";

export type PaymentEventType = "payment.paid" | "payment.failed" | "payment.cancelled";

/** تراکنش پرداخت یک سفارش نزد درگاه؛ تا زمان اتصال درگاه واقعی هیچ ردیفی از مسیر عمومی ساخته نمی‌شود. */
export type PaymentIntent = {
  id: string;
  orderId: string;
  provider: string;
  providerReference: string | null;
  status: PaymentIntentStatus;
  amount: number;
  currency: string;
  redirectUrl: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
};

export type PaymentAvailability = {
  enabled: boolean;
  provider: string;
  /** دلیل غیرفعال بودن؛ اگر درگاه فعال باشد null است. */
  reason: string | null;
};

export type DeliverableType = "file" | "license" | "service";

export type DeliverableStatus = "pending" | "available" | "delivered" | "revoked";

/** محتوای قابل تحویل یک قلم سفارش پس از پرداخت موفق (فایل/لایسنس/سرویس). */
export type Deliverable = {
  id: string;
  orderId: string;
  productId: string | null;
  type: DeliverableType;
  status: DeliverableStatus;
  title: string;
  filePath: string | null;
  licenseKey: string | null;
  serviceNote: string | null;
  expiresAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/** نمای تحویل‌شونده به کاربر: فقط برای فایل در دسترس لینک موقت امضاشده دارد. */
export type DeliverableView = Deliverable & {
  downloadUrl: string | null;
  downloadExpiresAt: string | null;
};
