/**
 * فهرست فونت‌های موجود در `public/fonts` که در `app/fonts.css` ثبت شده‌اند.
 *
 * حالت پیش‌فرض (`mix`) هر بخش سایت را با فونت اختصاصی خودش نمایش می‌دهد تا
 * همهٔ خانواده‌های فونت موجود دیده شوند. با انتخاب هر فونت، همان فونت روی کل
 * سایت اعمال می‌شود.
 */
export type SiteFont = {
  /** شناسهٔ یکتا برای ذخیره در localStorage و انتخاب در رابط کاربری */
  id: string;
  /** نام نمایشی فارسی */
  label: string;
  /** نام نمایشی انگلیسی */
  labelEn: string;
  /** مقدار CSS font-family؛ برای حالت `mix` خالی است */
  family: string;
  /** توضیح کوتاه کاربرد */
  note: string;
};

export const MIX_FONT_ID = "mix";

export const SITE_FONTS: SiteFont[] = [
  {
    id: MIX_FONT_ID,
    label: "ترکیب همهٔ فونت‌ها",
    labelEn: "All fonts mix",
    family: "",
    note: "پیش‌فرض سایت؛ هر بخش با فونت اختصاصی خودش",
  },
  {
    id: "shabnam",
    label: "شبنم",
    labelEn: "Shabnam",
    family: '"Shabnam", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "خوانا و مدرن برای متن‌های بلند",
  },
  {
    id: "shabnam-fd",
    label: "شبنم (ارقام فارسی)",
    labelEn: "Shabnam FD",
    family: '"Shabnam FD", "Shabnam", Tahoma, sans-serif',
    note: "ارقام فارسی به‌صورت پیش‌فرض",
  },
  {
    id: "vazirmatn",
    label: "وزیرمتن",
    labelEn: "Vazirmatn",
    family: '"Vazirmatn", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "فونت پیشین سایت با ۹ وزن",
  },
  {
    id: "vazir",
    label: "وزیر",
    labelEn: "Vazir",
    family: '"Vazir", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "نسخهٔ کلاسیک وزیر",
  },
  {
    id: "vazir-fd",
    label: "وزیر (ارقام فارسی)",
    labelEn: "Vazir FD",
    family: '"Vazir FD", "Vazir", Tahoma, sans-serif',
    note: "وزیر با ارقام فارسی",
  },
  {
    id: "iran",
    label: "ایران",
    labelEn: "IRAN",
    family: '"IRAN", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "تیتل‌های رسمی و قدرتمند",
  },
  {
    id: "iran-fanum",
    label: "ایران (ارقام فارسی)",
    labelEn: "IRAN FaNum",
    family: '"IRAN FaNum", "IRAN", Tahoma, sans-serif',
    note: "ایران با ارقام فارسی",
  },
  {
    id: "iran-kharazmi",
    label: "ایران خوارزمی",
    labelEn: "IRAN Kharazmi",
    family: '"IRAN Kharazmi", "IRAN", Tahoma, sans-serif',
    note: "خوش‌نویسی کلاسیک برای تیترهای ویژه",
  },
  {
    id: "iran-marker",
    label: "ایران مارکر",
    labelEn: "IRAN Marker",
    family: '"IRAN Marker", "IRAN", Tahoma, sans-serif',
    note: "نمایشی و برندمحور",
  },
  {
    id: "iran-rounded",
    label: "ایران راندد",
    labelEn: "IRAN Rounded",
    family: '"IRAN Rounded", "IRAN", Tahoma, sans-serif',
    note: "گوشه‌های نرم برای تیترهای دوستانه",
  },
  {
    id: "iransans",
    label: "ایران‌سنس",
    labelEn: "IRANSans",
    family: '"IRANSans", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "مناسب منو و متن‌های رابط کاربری",
  },
  {
    id: "parastoo",
    label: "پرستو",
    labelEn: "Parastoo",
    family: '"Parastoo", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "ادبی و متفاوت برای عنوان محصولات",
  },
  {
    id: "samim",
    label: "صمیم",
    labelEn: "Samim",
    family: '"Samim", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "دکمه‌ها و متن‌های کوتاه",
  },
  {
    id: "samim-fd",
    label: "صمیم (ارقام فارسی)",
    labelEn: "Samim FD",
    family: '"Samim FD", "Samim", Tahoma, sans-serif',
    note: "صمیم با ارقام فارسی",
  },
  {
    id: "tanha",
    label: "تنها",
    labelEn: "Tanha",
    family: '"Tanha", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "سبک و ظریف برای قیمت‌ها و اعداد",
  },
  {
    id: "yekan",
    label: "یکان",
    labelEn: "Yekan",
    family: '"Yekan", "Vazirmatn Variable", Tahoma, sans-serif',
    note: "برچسب‌ها و نشان‌های کوچک",
  },
];

export const DEFAULT_FONT_ID = MIX_FONT_ID;

export function findFont(id: string | null | undefined): SiteFont {
  return SITE_FONTS.find((font) => font.id === id) ?? SITE_FONTS[0];
}

/**
 * متغیرهای CSS نقش‌های تایپوگرافی که با انتخاب یک فونت سراسری بازنویسی می‌شوند.
 * هر یک از ۱۶ خانوادهٔ فونت موجود در public/fonts دست‌کم یک متغیر دارد.
 */
export const FONT_ROLE_VARS = [
  "--font-sans",
  "--font-display",
  "--font-display-rounded",
  "--font-accent",
  "--font-brand",
  "--font-nav",
  "--font-ui",
  "--font-editorial",
  "--font-numeric",
  "--font-label",
  "--font-input",
  "--font-core",
  "--font-digits",
  "--font-digits-strong",
  "--font-digits-ui",
  "--font-digits-input",
] as const;
