"use client";

import { createContext, useContext } from "react";
import type { Translator } from "@/lib/i18n";
import type { AppNotification, User } from "@/lib/mock-data";
import type { CategoryInfo, Product } from "@/lib/products";
import type { CurrencyConfig, Direction, HeaderConfig, Lang, ThemeMode } from "@/lib/types";
import type { SiteFont } from "@/lib/fonts";

export type AuthMode = "login" | "signup";
export type ToastTone = "success" | "info" | "error";

export type ToastItem = {
  id: number;
  message: string;
  tone: ToastTone;
};

export type CartLine = {
  id: string;
  qty: number;
};

export type StoreContextValue = {
  /* داده‌ها */
  config: HeaderConfig;
  isPreview: boolean;
  user: User | null;
  products: Product[];
  categories: CategoryInfo[];
  getProduct: (productId: string | null | undefined) => Product | undefined;
  getCategory: (categoryKey: string | null | undefined) => CategoryInfo | undefined;
  theme: ThemeMode;
  lang: Lang;
  dir: Direction;
  font: SiteFont;
  fonts: SiteFont[];
  currency: CurrencyConfig;
  currencies: CurrencyConfig[];
  cart: CartLine[];
  cartCount: number;
  cartSubtotal: number;
  wishlist: string[];
  notifications: AppNotification[];
  unreadCount: number;

  /* وضعیت رابط */
  authMode: AuthMode | null;
  cartOpen: boolean;
  wishlistOpen: boolean;
  notificationsOpen: boolean;
  mobileMenuOpen: boolean;
  mobileSearchOpen: boolean;
  productId: string | null;
  logoutOpen: boolean;
  toasts: ToastItem[];

  /* ابزارها */
  t: Translator;
  formatPrice: (toman: number) => string;

  /* تنظیمات */
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (lang: Lang) => void;
  setCurrency: (code: string) => void;
  setFont: (fontId: string) => void;

  /* حساب کاربری */
  /** فقط در پیش‌نمایش پنل ادمین برای انتخاب نقش نمایشی استفاده می‌شود. */
  loginAs: (key: "buyer" | "vip" | "admin") => void;
  loginWithUser: (user: User, created?: boolean) => void;
  logout: () => void;
  openAuth: (mode?: AuthMode) => void;
  closeAuth: () => void;
  setAuthMode: (mode: AuthMode) => void;
  openLogout: () => void;
  closeLogout: () => void;

  /* لایه‌ها */
  openCart: () => void;
  closeCart: () => void;
  openWishlist: () => void;
  closeWishlist: () => void;
  openNotifications: () => void;
  closeNotifications: () => void;
  toggleNotifications: () => void;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
  openMobileSearch: () => void;
  closeMobileSearch: () => void;
  openProduct: (productId: string) => void;
  closeProduct: () => void;
  closeTransientPanels: () => void;

  /* سبد خرید و علاقه‌مندی‌ها */
  addToCart: (productId: string, qty?: number, silent?: boolean) => void;
  buyNow: (productId: string) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  moveWishlistToCart: (productId: string) => void;

  /* اعلان‌ها */
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  /* توست */
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
};

export const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
