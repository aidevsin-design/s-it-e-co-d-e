"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { translate, type Translator } from "@/lib/i18n";
import { MOCK_USERS, notificationsForUser, userForKey, type User } from "@/lib/mock-data";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "@/lib/seed-data";
import { formatPrice as formatProductPrice, getCurrency, type CategoryInfo, type Product } from "@/lib/products";
import { buildThemeCss } from "@/lib/theme";
import { DEFAULT_FONT_ID, FONT_ROLE_VARS, MIX_FONT_ID, SITE_FONTS, findFont } from "@/lib/fonts";
import type { HeaderConfig, Lang, PreviewUserKey, ThemeMode } from "@/lib/types";
import { pick } from "@/lib/utils";
import { GlobalOverlays } from "@/components/overlays/GlobalOverlays";
import {
  StoreContext,
  type AuthMode,
  type CartLine,
  type StoreContextValue,
  type ToastItem,
  type ToastTone,
} from "./StoreContext";

export type PreviewState = {
  config: HeaderConfig;
  userKey: PreviewUserKey;
  theme: ThemeMode;
  lang: Lang;
};

type StoreProviderProps = {
  initialConfig: HeaderConfig;
  initialUser?: User | null;
  initialProducts?: Product[];
  initialCategories?: CategoryInfo[];
  previewState?: PreviewState | null;
  children: ReactNode;
};

const STORAGE = {
  theme: "kodra:theme",
  lang: "kodra:lang",
  currency: "kodra:currency",
  font: "kodra:font",
  cart: "kodra:cart:v1",
  wishlist: "kodra:wishlist:v1",
  readPrefix: "kodra:notifications-read:",
} as const;

const EMPTY_CART: CartLine[] = [];
const EMPTY_WISHLIST: string[] = [];
const EMPTY_PRODUCTS: Product[] = [];
const EMPTY_CATEGORIES: CategoryInfo[] = [];
const MAX_QTY = 9;

function resolveInitialTheme(config: HeaderConfig, previewState?: PreviewState | null): ThemeMode {
  if (previewState) return previewState.theme;
  return config.behavior.defaultTheme === "dark" ? "dark" : "light";
}

export function StoreProvider({
  initialConfig,
  initialUser = null,
  initialProducts,
  initialCategories,
  previewState = null,
  children,
}: StoreProviderProps) {
  const isPreview = Boolean(previewState);
  const router = useRouter();
  const pathname = usePathname();

  /* --------------------------- products & categories --------------------- */
  const products = isPreview ? SEED_PRODUCTS : (initialProducts ?? EMPTY_PRODUCTS);
  const categories = isPreview ? SEED_CATEGORIES : (initialCategories ?? EMPTY_CATEGORIES);
  const productMap = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const categoryMap = useMemo(() => new Map(categories.map((category) => [category.key, category])), [categories]);

  const getProduct = useCallback(
    (productId: string | null | undefined) => (productId ? productMap.get(productId) : undefined),
    [productMap],
  );
  const getCategory = useCallback(
    (categoryKey: string | null | undefined) => (categoryKey ? categoryMap.get(categoryKey) : undefined),
    [categoryMap],
  );

  /* --------------------------- preferences state -------------------------- */
  const [hydrated, setHydrated] = useState<boolean>(isPreview);
  const [themeState, setThemeState] = useState<ThemeMode>(() => resolveInitialTheme(initialConfig, previewState));
  const [langState, setLangState] = useState<Lang>(() => previewState?.lang ?? initialConfig.behavior.defaultLanguage);
  const [currencyState, setCurrencyState] = useState<string>(initialConfig.behavior.defaultCurrency);
  const [fontIdState, setFontIdState] = useState<string>(DEFAULT_FONT_ID);
  const [userState, setUserState] = useState<User | null>(() => (previewState ? userForKey(previewState.userKey) : initialUser));

  /* overrides محلی داخل iframe پیش‌نمایش (بدون ذخیره‌سازی) */
  const [previewUserOverride, setPreviewUserOverride] = useState<{ value: User | null } | null>(null);
  const [previewTheme, setPreviewTheme] = useState<ThemeMode | null>(null);
  const [previewLang, setPreviewLang] = useState<Lang | null>(null);
  const prevPreviewRef = useRef({
    userKey: previewState?.userKey,
    theme: previewState?.theme,
    lang: previewState?.lang,
  });

  useEffect(() => {
    if (!previewState) return;
    const prev = prevPreviewRef.current;
    if (prev.userKey !== previewState.userKey) setPreviewUserOverride(null);
    if (prev.theme !== previewState.theme) setPreviewTheme(null);
    if (prev.lang !== previewState.lang) setPreviewLang(null);
    prevPreviewRef.current = {
      userKey: previewState.userKey,
      theme: previewState.theme,
      lang: previewState.lang,
    };
  }, [previewState]);

  // اگر کاربر سمت سرور عوض شد (مثلاً بعد از refresh یا خروج در تب دیگر)، وضعیت کلاینت هم همگام شود.
  const [syncedInitialUser, setSyncedInitialUser] = useState(initialUser);
  if (!previewState && initialUser !== syncedInitialUser) {
    setSyncedInitialUser(initialUser);
    setUserState(initialUser ?? null);
  }

  /* ------------------------------- derived -------------------------------- */
  const config = previewState ? previewState.config : initialConfig;
  const theme: ThemeMode = previewState ? (previewTheme ?? previewState.theme) : themeState;
  const lang: Lang = previewState ? (previewLang ?? previewState.lang) : langState;
  const dir = lang === "fa" ? "rtl" : "ltr";
  const font = useMemo(() => findFont(fontIdState), [fontIdState]);
  const user: User | null = previewState
    ? (previewUserOverride ? previewUserOverride.value : userForKey(previewState.userKey))
    : userState;

  const currencies = useMemo(() => config.currencies.filter((c) => c.enabled), [config.currencies]);
  const currency = useMemo(
    () => getCurrency(config.currencies, currencyState) ?? currencies[0] ?? config.currencies[0],
    [config.currencies, currencyState, currencies],
  );

  /* ------------------------------ other state ----------------------------- */
  const [cart, setCart] = useState<CartLine[]>(EMPTY_CART);
  const [wishlist, setWishlist] = useState<string[]>(EMPTY_WISHLIST);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [hydratedKey, setHydratedKey] = useState(0);

  const [authMode, setAuthModeState] = useState<AuthMode | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [productId, setProductId] = useState<string | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const userId = user?.id ?? null;
  const previewUserKey = previewState?.userKey;

  /* --------------------------- hydration from LS -------------------------- */
  /* eslint-disable react-hooks/set-state-in-effect -- خواندن localStorage فقط بعد از mount ممکن است تا با HTML سرور تداخل نکند */
  useEffect(() => {
    if (previewState) return;
    try {
      const storedTheme = window.localStorage.getItem(STORAGE.theme);
      if (storedTheme === "light" || storedTheme === "dark") {
        setThemeState(storedTheme);
      } else if (initialConfig.behavior.defaultTheme === "system") {
        setThemeState(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      }
      const storedLang = window.localStorage.getItem(STORAGE.lang);
      if (storedLang === "fa" || storedLang === "en") setLangState(storedLang);
      const storedCurrency = window.localStorage.getItem(STORAGE.currency);
      if (storedCurrency && initialConfig.currencies.some((c) => c.code === storedCurrency && c.enabled)) {
        setCurrencyState(storedCurrency);
      }
      const storedFont = window.localStorage.getItem(STORAGE.font);
      if (storedFont && SITE_FONTS.some((fontItem) => fontItem.id === storedFont)) {
        setFontIdState(storedFont);
      }
      const rawCart = window.localStorage.getItem(STORAGE.cart);
      if (rawCart) {
        const parsed: unknown = JSON.parse(rawCart);
        if (Array.isArray(parsed)) {
          const lines = parsed
            .filter(
              (line): line is CartLine =>
                typeof line === "object" &&
                line !== null &&
                typeof (line as CartLine).id === "string" &&
                productMap.has((line as CartLine).id),
            )
            .map((line) => ({
              id: line.id,
              qty: Math.max(1, Math.min(MAX_QTY, Math.round(Number(line.qty) || 1))),
            }));
          setCart(lines);
        }
      }
      const rawWishlist = window.localStorage.getItem(STORAGE.wishlist);
      if (rawWishlist) {
        const parsed: unknown = JSON.parse(rawWishlist);
        if (Array.isArray(parsed)) {
          setWishlist(parsed.filter((id): id is string => typeof id === "string" && productMap.has(id)));
        }
      }
    } catch {
      /* localStorage might be unavailable (private mode) — defaults still work */
    }
    setHydrated(true);
    setHydratedKey((value) => value + 1);
    // فقط یک‌بار در mount واکشی می‌شود؛ تغییر لیست محصولات در همین نشست نباید سبد/علاقه‌مندی را بازنویسی کند.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* ----------------------------- persistence ------------------------------ */
  useEffect(() => {
    if (!hydrated || isPreview) return;
    try {
      window.localStorage.setItem(STORAGE.theme, themeState);
    } catch {
      /* ignore */
    }
  }, [themeState, hydrated, isPreview]);

  useEffect(() => {
    if (!hydrated || isPreview) return;
    try {
      window.localStorage.setItem(STORAGE.lang, langState);
    } catch {
      /* ignore */
    }
  }, [langState, hydrated, isPreview]);

  useEffect(() => {
    if (!hydrated || isPreview) return;
    try {
      window.localStorage.setItem(STORAGE.currency, currency.code);
    } catch {
      /* ignore */
    }
  }, [currency.code, hydrated, isPreview]);

  useEffect(() => {
    if (!hydrated || isPreview) return;
    try {
      window.localStorage.setItem(STORAGE.font, font.id);
    } catch {
      /* ignore */
    }
  }, [font.id, hydrated, isPreview]);

  useEffect(() => {
    if (!hydrated || isPreview) return;
    try {
      window.localStorage.setItem(STORAGE.cart, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart, hydrated, isPreview]);

  useEffect(() => {
    if (!hydrated || isPreview) return;
    try {
      window.localStorage.setItem(STORAGE.wishlist, JSON.stringify(wishlist));
    } catch {
      /* ignore */
    }
  }, [wishlist, hydrated, isPreview]);

  /* eslint-disable react-hooks/set-state-in-effect -- شناسه‌های خوانده‌شده از localStorage باید بعد از hydration و با تغییر کاربر همگام شوند */
  useEffect(() => {
    if (isPreview) {
      setReadIds([]);
      return;
    }
    if (!hydrated) return;
    if (!userId) {
      setReadIds([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`${STORAGE.readPrefix}${userId}`);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      setReadIds(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : []);
    } catch {
      setReadIds([]);
    }
  }, [userId, hydrated, isPreview, previewUserKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* --------------------------- document theming --------------------------- */
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "fa" ? "rtl" : "ltr";
  }, [lang]);

  // فونت سایت: در حالت ترکیبی، متغیرهای نقش‌ها از app/typography.css می‌آیند.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.font = font.id;
    if (font.id === MIX_FONT_ID || !font.family) {
      for (const varName of FONT_ROLE_VARS) root.style.removeProperty(varName);
      return;
    }
    for (const varName of FONT_ROLE_VARS) root.style.setProperty(varName, font.family);
  }, [font]);

  const modalOpen =
    authMode !== null || cartOpen || wishlistOpen || Boolean(productId) || logoutOpen || mobileMenuOpen || mobileSearchOpen;

  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen]);

  /* --------------------------------- toasts -------------------------------- */
  const toastIdRef = useRef(0);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  void hydratedKey;

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const toast = useCallback((message: string, tone: ToastTone = "success") => {
    toastIdRef.current += 1;
    const id = toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
      timersRef.current.delete(id);
    }, 3800);
    timersRef.current.set(id, timer);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  /* -------------------------------- helpers ------------------------------- */
  const t = useCallback<Translator>((key, params) => translate(lang, key, params), [lang]);

  /* ------------------------------ preferences ----------------------------- */
  const setTheme = useCallback(
    (next: ThemeMode) => {
      if (previewState) setPreviewTheme(next);
      else setThemeState(next);
    },
    [previewState],
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  const setLang = useCallback(
    (next: Lang) => {
      if (previewState) setPreviewLang(next);
      else setLangState(next);
    },
    [previewState],
  );

  const setCurrency = useCallback((code: string) => {
    setCurrencyState(code);
  }, []);

  const setFont = useCallback((fontId: string) => {
    setFontIdState(findFont(fontId).id);
  }, []);

  /* ------------------------------- overlays ------------------------------- */
  const closePanelsFor = useCallback(
    (keep: "auth" | "cart" | "wishlist" | "notifications" | "mobileMenu" | "mobileSearch" | "product" | "logout") => {
      if (keep !== "auth") setAuthModeState(null);
      if (keep !== "cart") setCartOpen(false);
      if (keep !== "wishlist") setWishlistOpen(false);
      if (keep !== "notifications") setNotificationsOpen(false);
      if (keep !== "mobileMenu") setMobileMenuOpen(false);
      if (keep !== "mobileSearch") setMobileSearchOpen(false);
      if (keep !== "product") setProductId(null);
      if (keep !== "logout") setLogoutOpen(false);
    },
    [],
  );

  const openAuth = useCallback(
    (mode: AuthMode = "login") => {
      closePanelsFor("auth");
      setAuthModeState(mode);
    },
    [closePanelsFor],
  );

  const closeAuth = useCallback(() => setAuthModeState(null), []);
  const setAuthMode = useCallback((mode: AuthMode) => setAuthModeState(mode), []);

  const openCart = useCallback(() => {
    closePanelsFor("cart");
    setCartOpen(true);
  }, [closePanelsFor]);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const openWishlist = useCallback(() => {
    closePanelsFor("wishlist");
    setWishlistOpen(true);
  }, [closePanelsFor]);
  const closeWishlist = useCallback(() => setWishlistOpen(false), []);

  const openNotifications = useCallback(() => {
    closePanelsFor("notifications");
    setNotificationsOpen(true);
  }, [closePanelsFor]);
  const closeNotifications = useCallback(() => setNotificationsOpen(false), []);

  const toggleNotifications = useCallback(() => {
    if (notificationsOpen) {
      setNotificationsOpen(false);
      return;
    }
    closePanelsFor("notifications");
    setNotificationsOpen(true);
  }, [closePanelsFor, notificationsOpen]);

  const openMobileMenu = useCallback(() => {
    closePanelsFor("mobileMenu");
    setMobileMenuOpen(true);
  }, [closePanelsFor]);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  const openMobileSearch = useCallback(() => {
    closePanelsFor("mobileSearch");
    setMobileSearchOpen(true);
  }, [closePanelsFor]);
  const closeMobileSearch = useCallback(() => setMobileSearchOpen(false), []);

  const openProduct = useCallback(
    (id: string) => {
      closePanelsFor("product");
      setProductId(id);
    },
    [closePanelsFor],
  );
  const closeProduct = useCallback(() => setProductId(null), []);

  const openLogout = useCallback(() => {
    closePanelsFor("logout");
    setLogoutOpen(true);
  }, [closePanelsFor]);
  const closeLogout = useCallback(() => setLogoutOpen(false), []);

  const closeTransientPanels = useCallback(() => {
    setNotificationsOpen(false);
  }, []);

  /* ------------------------------- account -------------------------------- */
  const loginWithUser = useCallback(
    (nextUser: User, created = false) => {
      if (previewState) {
        setPreviewUserOverride({ value: nextUser });
      } else {
        setUserState(nextUser);
        router.refresh();
      }
      setAuthModeState(null);
      setMobileMenuOpen(false);
      setNotificationsOpen(false);
      setLogoutOpen(false);
      toast(t(created ? "auth.created" : "auth.welcome", { name: pick(nextUser.name, lang) }), "success");
    },
    [lang, previewState, router, t, toast],
  );

  const loginAs = useCallback(
    (key: "buyer" | "vip" | "admin") => {
      // ورود آزمایشی فقط داخل پیش‌نمایش پنل ادمین مجاز است؛ در فروشگاه واقعی همیشه API ورود استفاده می‌شود.
      if (!previewState) return;
      const next = MOCK_USERS[key];
      if (next) loginWithUser(next, false);
    },
    [loginWithUser, previewState],
  );

  const logout = useCallback(async () => {
    if (previewState) {
      setPreviewUserOverride({ value: null });
    } else {
      try {
        const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
        if (!response.ok) throw new Error("logout failed");
      } catch {
        toast(t("auth.logoutError"), "error");
        return;
      }
      setUserState(null);
      setLogoutOpen(false);
      setNotificationsOpen(false);
      setMobileMenuOpen(false);
      setProductId(null);
      if (pathname?.startsWith("/admin")) {
        router.replace("/login");
      }
      router.refresh();
    }
    setLogoutOpen(false);
    setNotificationsOpen(false);
    setMobileMenuOpen(false);
    setProductId(null);
    toast(t("auth.loggedOut"), "info");
  }, [pathname, previewState, router, t, toast]);

  /* --------------------------------- cart --------------------------------- */
  const addToCart = useCallback(
    (id: string, qty = 1, silent = false) => {
      const product = productMap.get(id);
      if (!product) return;
      const amount = Math.max(1, Math.min(MAX_QTY, Math.round(qty)));
      setCart((prev) => {
        const existing = prev.find((line) => line.id === id);
        if (existing) {
          return prev.map((line) => (line.id === id ? { ...line, qty: Math.min(MAX_QTY, line.qty + amount) } : line));
        }
        return [...prev, { id, qty: amount }];
      });
      if (!silent) toast(t("cart.added", { name: pick(product.name, lang) }), "success");
    },
    [lang, productMap, t, toast],
  );

  const buyNow = useCallback(
    (id: string) => {
      addToCart(id, 1, true);
      closePanelsFor("cart");
      setCartOpen(true);
    },
    [addToCart, closePanelsFor],
  );

  const updateCartQty = useCallback((id: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((line) => line.id !== id);
      const nextQty = Math.max(1, Math.min(MAX_QTY, Math.round(qty)));
      return prev.map((line) => (line.id === id ? { ...line, qty: nextQty } : line));
    });
  }, []);

  const removeFromCart = useCallback(
    (id: string) => {
      setCart((prev) => prev.filter((line) => line.id !== id));
      toast(t("cart.removed"), "info");
    },
    [t, toast],
  );

  const clearCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  /* ------------------------------- wishlist ------------------------------- */
  const toggleWishlist = useCallback(
    (id: string) => {
      const product = productMap.get(id);
      if (!product) return;
      const exists = wishlist.includes(id);
      setWishlist((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
      toast(
        t(exists ? "wishlist.remove" : "wishlist.add", { name: pick(product.name, lang) }),
        exists ? "info" : "success",
      );
    },
    [lang, productMap, t, toast, wishlist],
  );

  const removeFromWishlist = useCallback(
    (id: string) => {
      const product = productMap.get(id);
      setWishlist((prev) => prev.filter((item) => item !== id));
      if (product) toast(t("wishlist.remove", { name: pick(product.name, lang) }), "info");
    },
    [lang, productMap, t, toast],
  );

  const moveWishlistToCart = useCallback(
    (id: string) => {
      const product = productMap.get(id);
      if (!product) return;
      addToCart(id, 1, true);
      setWishlist((prev) => prev.filter((item) => item !== id));
      toast(t("wishlist.moved", { name: pick(product.name, lang) }), "success");
    },
    [addToCart, lang, productMap, t, toast],
  );

  /* ----------------------------- notifications ---------------------------- */
  // اعلان‌های آزمایشی فقط در پیش‌نمایش پنل ادمین نمایش داده می‌شوند؛
  // برای کاربران واقعی تا اتصال جدول اعلان‌ها، لیست خالی و صادقانه است.
  const notifications = useMemo(() => {
    if (!previewState) return [];
    return notificationsForUser(userId).map((n) => ({ ...n, unread: n.unread && !readIds.includes(n.id) }));
  }, [previewState, userId, readIds]);
  const unreadCount = useMemo(() => notifications.filter((n) => n.unread).length, [notifications]);

  const persistReadIds = useCallback(
    (next: string[]) => {
      if (previewState || !userId) return;
      try {
        window.localStorage.setItem(`${STORAGE.readPrefix}${userId}`, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    },
    [previewState, userId],
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (readIds.includes(id)) return;
      const next = [...readIds, id];
      setReadIds(next);
      persistReadIds(next);
    },
    [persistReadIds, readIds],
  );

  const markAllNotificationsRead = useCallback(() => {
    const unreadIds = notifications.filter((n) => n.unread).map((n) => n.id);
    if (unreadIds.length === 0) return;
    const next = Array.from(new Set([...readIds, ...unreadIds]));
    setReadIds(next);
    persistReadIds(next);
    toast(t("notifications.markedAll"), "success");
  }, [notifications, persistReadIds, readIds, t, toast]);

  /* -------------------------------- derived ------------------------------- */
  const cartCount = useMemo(() => cart.reduce((sum, line) => sum + line.qty, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, line) => sum + (productMap.get(line.id)?.price ?? 0) * line.qty, 0),
    [cart, productMap],
  );

  const formatPrice = useCallback((toman: number) => formatProductPrice(toman, currency, lang), [currency, lang]);

  const themeCss = useMemo(() => buildThemeCss(config.appearance), [config.appearance]);

  const value: StoreContextValue = {
    config,
    isPreview,
    user,
    products,
    categories,
    getProduct,
    getCategory,
    theme,
    lang,
    dir,
    font,
    fonts: SITE_FONTS,
    currency,
    currencies,
    cart,
    cartCount,
    cartSubtotal,
    wishlist,
    notifications,
    unreadCount,
    authMode,
    cartOpen,
    wishlistOpen,
    notificationsOpen,
    mobileMenuOpen,
    mobileSearchOpen,
    productId,
    logoutOpen,
    toasts,
    t,
    formatPrice,
    setTheme,
    toggleTheme,
    setLang,
    setCurrency,
    setFont,
    loginAs,
    loginWithUser,
    logout,
    openAuth,
    closeAuth,
    setAuthMode,
    openLogout,
    closeLogout,
    openCart,
    closeCart,
    openWishlist,
    closeWishlist,
    openNotifications,
    closeNotifications,
    toggleNotifications,
    openMobileMenu,
    closeMobileMenu,
    openMobileSearch,
    closeMobileSearch,
    openProduct,
    closeProduct,
    closeTransientPanels,
    addToCart,
    buyNow,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    removeFromWishlist,
    moveWishlistToCart,
    markNotificationRead,
    markAllNotificationsRead,
    toast,
    dismissToast,
  };

  // در حالت پیش‌نمایش متغیرها را روی یک کانتینر محلی اعمال می‌کنیم تا با تم سایت تداخل نکند.
  const previewVars = useMemo(() => {
    if (!isPreview) return null;
    const vars: Record<string, string> = {};
    const re = /(--s-[a-z0-9-]+)\s*:\s*([^;]+);/g;
    const block =
      theme === "dark"
        ? (themeCss.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\}/)?.[1] ?? "")
        : (themeCss.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "");
    let m: RegExpExecArray | null;
    while ((m = re.exec(block))) vars[m[1]] = m[2].trim();
    return vars;
  }, [isPreview, theme, themeCss]);

  return (
    <StoreContext.Provider value={value}>
      {!isPreview && <style id="kodra-theme-tokens" dangerouslySetInnerHTML={{ __html: themeCss }} />}
      {isPreview ? (
        <div className="s-preview-scope" data-theme={theme} style={previewVars as React.CSSProperties}>
          {children}
          <GlobalOverlays />
        </div>
      ) : (
        <>
          {children}
          <GlobalOverlays />
        </>
      )}
    </StoreContext.Provider>
  );
}
