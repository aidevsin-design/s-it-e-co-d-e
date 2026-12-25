import type { IconName } from "./icons";
import type { LocalizedText, PreviewUserKey, User } from "./types";

export type { User };

const both = (fa: string, en: string): LocalizedText => ({ fa, en });

export const MOCK_USERS: Record<Exclude<PreviewUserKey, "guest">, User> = {
  buyer: {
    id: "u-sara",
    key: "buyer",
    name: both("سارا محمدی", "Sara Mohammadi"),
    initials: both("س", "S"),
    email: "sara.mohammadi@example.com",
    phone: "0912 345 6789",
    roles: ["buyer"],
    level: "pro",
    wallet: 2_450_000,
    monthlyIncome: 0,
    points: 1240,
    rank: both("رتبه ۸۴۵ جامعه کدرا", "#845 in the Kodra community"),
    ordersCount: 7,
    avatarTone: "brand",
  },
  vip: {
    id: "u-arash",
    key: "vip",
    name: both("آرش کریمی", "Arash Karimi"),
    initials: both("آ", "A"),
    email: "arash@devstudio.ir",
    phone: "0919 222 8844",
    roles: ["seller", "vip"],
    level: "vip",
    wallet: 18_650_000,
    monthlyIncome: 42_300_000,
    points: 6840,
    rank: both("فروشنده برگزیده", "Top-rated seller"),
    ordersCount: 23,
    avatarTone: "amber",
  },
  admin: {
    id: "u-negar",
    key: "admin",
    name: both("نگار رضایی", "Negar Rezaei"),
    initials: both("ن", "N"),
    email: "negar@kodra.ir",
    phone: "0912 000 1122",
    roles: ["admin", "seller"],
    level: "vip",
    wallet: 9_200_000,
    monthlyIncome: 12_800_000,
    points: 9200,
    rank: both("مدیر پلتفرم", "Platform admin"),
    ordersCount: 11,
    avatarTone: "ink",
  },
};

export const PREVIEW_USER_KEYS: PreviewUserKey[] = ["guest", "buyer", "vip", "admin"];

export function userForKey(key: PreviewUserKey): User | null {
  if (key === "guest") return null;
  return MOCK_USERS[key] ?? null;
}

export function userByKey(key: string): User | null {
  if (key === "buyer" || key === "vip" || key === "admin") return MOCK_USERS[key];
  return null;
}

export function userForKeyOrId(key: string): User | null {
  return Object.values(MOCK_USERS).find((u) => u.id === key) ?? userByKey(key);
}

/* -------------------------------------------------------------------------- */
/*                                 اعلان‌ها                                   */
/* -------------------------------------------------------------------------- */

export type NotificationTone = "brand" | "accent" | "danger" | "neutral";

export type AppNotification = {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  time: LocalizedText;
  icon: IconName;
  tone: NotificationTone;
  unread: boolean;
  href: string;
};

export const NOTIFICATIONS: Record<string, AppNotification[]> = {
  "u-sara": [
    {
      id: "n-sara-1",
      title: both("آپدیت جدید برای اسکریپت فروشگاه", "New update for Digital Store Script"),
      body: both(
        "نسخه ۲.۴.۰ با پشتیبانی از پرداخت اشتراکی منتشر شد. همین حالا از حساب خود دانلود کنید.",
        "Version 2.4.0 adds subscription billing. Download it now from your account.",
      ),
      time: both("۲۵ دقیقه پیش", "25 min ago"),
      icon: "Download",
      tone: "brand",
      unread: true,
      href: "/account/orders",
    },
    {
      id: "n-sara-2",
      title: both("پاسخ تیکت پشتیبانی", "Support ticket reply"),
      body: both(
        "تیم پشتیبانی به تیکت «راه‌اندازی درگاه پرداخت» پاسخ داد.",
        "Our team replied to your “Payment gateway setup” ticket.",
      ),
      time: both("۲ ساعت پیش", "2 hours ago"),
      icon: "Headphones",
      tone: "neutral",
      unread: true,
      href: "/account/tickets",
    },
    {
      id: "n-sara-3",
      title: both("کوپن ۱۵٪ برای خرید بعدی", "A 15% coupon for your next order"),
      body: both(
        "کد KODRA15 تا پایان هفته برای همه ربات‌ها فعال است.",
        "Use KODRA15 on any bot before the weekend ends.",
      ),
      time: both("دیروز", "Yesterday"),
      icon: "Ticket",
      tone: "accent",
      unread: true,
      href: "/account/coupons",
    },
    {
      id: "n-sara-4",
      title: both("فاکتور سفارش صادر شد", "Order invoice issued"),
      body: both("فاکتور سفارش #۴۶۸۲ در بخش سفارش‌های شما قابل مشاهده است.", "Invoice for order #4682 is ready in your orders."),
      time: both("۳ روز پیش", "3 days ago"),
      icon: "FileText",
      tone: "neutral",
      unread: false,
      href: "/account/orders",
    },
  ],
  "u-arash": [
    {
      id: "n-vip-1",
      title: both("فروش جدید: ربات دایرکت اینستاگرام", "New sale: AI Instagram DM Bot"),
      body: both("یک نسخه ماهانه فروخته شد. مبلغ ۱٬۷۵۵٬۰۰۰ تومان به کیف پول شما اضافه شد.", "A monthly plan was sold. 1,755,000 Toman was added to your wallet."),
      time: both("۱۲ دقیقه پیش", "12 min ago"),
      icon: "HandCoins",
      tone: "brand",
      unread: true,
      href: "/seller/finance",
    },
    {
      id: "n-vip-2",
      title: both("درخواست تسویه تأیید شد", "Payout request approved"),
      body: both("مبلغ ۱۸٬۶۵۰٬۰۰۰ تومان تا پایان امروز به حساب شما واریز می‌شود.", "18,650,000 Toman is on its way to your bank account today."),
      time: both("۴۵ دقیقه پیش", "45 min ago"),
      icon: "Wallet",
      tone: "brand",
      unread: true,
      href: "/seller/finance",
    },
    {
      id: "n-vip-3",
      title: both("نظر جدید روی محصول شما", "New review on your product"),
      body: both("خریدار «افزونه مدیریت لایسنس» ۵ ستاره ثبت کرد: «نصب سریع و پشتیبانی عالی».", "A buyer rated License Manager 5 stars: “Fast setup and great support.”"),
      time: both("۲ ساعت پیش", "2 hours ago"),
      icon: "Star",
      tone: "accent",
      unread: true,
      href: "/seller/products",
    },
    {
      id: "n-vip-4",
      title: both("دسترسی زودهنگام به API صوتی جدید", "Early access to a new voice API"),
      body: both("به‌عنوان فروشنده VIP می‌توانید پیش از انتشار عمومی، API گفتار فارسی ۲.۰ را تست کنید.", "As a VIP seller you can test Persian TTS 2.0 before its public launch."),
      time: both("دیروز", "Yesterday"),
      icon: "Crown",
      tone: "accent",
      unread: true,
      href: "/account/vip",
    },
    {
      id: "n-vip-5",
      title: both("گزارش هفتگی فروش آماده شد", "Your weekly sales report is ready"),
      body: both("این هفته ۲۴٪ رشد داشتی؛ جزئیات را در داشبورد فروشنده ببین.", "You grew 24% this week — see the details in your seller dashboard."),
      time: both("۲ روز پیش", "2 days ago"),
      icon: "ChartColumn",
      tone: "neutral",
      unread: true,
      href: "/seller",
    },
    {
      id: "n-vip-6",
      title: both("آپدیت نسخه ربات تلگرام", "Telegram bot update released"),
      body: both("نسخه ۳.۱.۰ منتشر شد؛ مشتریان شما می‌توانند آپدیت را از حساب خود دریافت کنند.", "Version 3.1.0 is out; your customers can grab it from their account."),
      time: both("۴ روز پیش", "4 days ago"),
      icon: "Bot",
      tone: "neutral",
      unread: false,
      href: "/seller/products",
    },
  ],
  "u-negar": [
    {
      id: "n-admin-1",
      title: both("درخواست فروشنده جدید", "New seller application"),
      body: both("«استودیو نوا» برای انتشار API تبدیل متن به گفتار درخواست داده است.", "“Nova Studio” applied to publish a text-to-speech API."),
      time: both("۸ دقیقه پیش", "8 min ago"),
      icon: "UserPlus",
      tone: "brand",
      unread: true,
      href: "/admin",
    },
    {
      id: "n-admin-2",
      title: both("هشدار امنیتی: تلاش ورود ناموفق", "Security alert: failed sign-in attempts"),
      body: both("۵ تلاش ناموفق برای ورود به حساب یکی از فروشندگان شناسایی شد.", "Five failed sign-in attempts were detected on a seller account."),
      time: both("۳۰ دقیقه پیش", "30 min ago"),
      icon: "ShieldCheck",
      tone: "danger",
      unread: true,
      href: "/account/security",
    },
    {
      id: "n-admin-3",
      title: both("گزارش مالی هفتگی پلتفرم", "Platform weekly finance report"),
      body: both("درآمد ناخالص این هفته ۲۸۴٬۰۰۰٬۰۰۰ تومان بود؛ ۱۲٪ بیشتر از هفته قبل.", "Gross revenue hit 284,000,000 Toman this week, up 12%."),
      time: both("۲ ساعت پیش", "2 hours ago"),
      icon: "ChartColumn",
      tone: "accent",
      unread: true,
      href: "/admin",
    },
    {
      id: "n-admin-4",
      title: both("تیکت اولویت‌دار جدید", "New priority ticket"),
      body: both("یک تیکت VIP درباره «تمدید لایسنس دامنه» منتظر پاسخ است.", "A VIP ticket about domain license renewal is waiting for a reply."),
      time: both("۳ ساعت پیش", "3 hours ago"),
      icon: "Headphones",
      tone: "accent",
      unread: true,
      href: "/account/tickets",
    },
    {
      id: "n-admin-5",
      title: both("محصول جدید در صف بررسی", "New product awaiting review"),
      body: both("«داشبورد مدیریت فروش» نسخه ۱.۱ برای بررسی فنی ارسال شد.", "Sales Admin Dashboard v1.1 was submitted for technical review."),
      time: both("دیروز", "Yesterday"),
      icon: "Boxes",
      tone: "neutral",
      unread: false,
      href: "/admin",
    },
  ],
};

export function notificationsForUser(userId: string | null | undefined): AppNotification[] {
  if (!userId) return [];
  return NOTIFICATIONS[userId] ?? [];
}
