import { z } from "zod";
import { ICON_NAMES } from "@/lib/icons";
import {
  DELIVERY_KINDS,
  PRODUCT_BADGE_TONES,
  PRODUCT_STATUSES,
  PRODUCT_TINTS,
  PRODUCT_UNITS,
} from "@/lib/products";

const ICON_SET = new Set<string>(ICON_NAMES);

const MAX_PRICE = 1_000_000_000_000;

export const PRODUCT_ID_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const requiredText = (max: number) => z.string().trim().min(1, "این فیلد الزامی است.").max(max, "متن بیش از حد طولانی است.");

const localizedRequired = (max: number) =>
  z.object({
    fa: requiredText(max),
    en: requiredText(max),
  });

const localizedOptional = (max: number) =>
  z.object({
    fa: z.string().trim().max(max, "متن بیش از حد طولانی است."),
    en: z.string().trim().max(max, "متن بیش از حد طولانی است."),
  });

const productBaseFields = {
  name: localizedRequired(160),
  tagline: localizedOptional(320),
  description: localizedOptional(4000),
  category: z.string().trim().min(1, "دسته‌بندی را انتخاب کنید.").max(80),
  price: z
    .number({ error: "قیمت باید عدد باشد." })
    .int("قیمت باید عدد صحیح (تومان) باشد.")
    .min(0, "قیمت نمی‌تواند منفی باشد.")
    .max(MAX_PRICE, "قیمت بیش از حد مجاز است."),
  compareAt: z
    .number({ error: "قیمت قبل از تخفیف باید عدد باشد." })
    .int("قیمت قبل از تخفیف باید عدد صحیح (تومان) باشد.")
    .min(0, "قیمت قبل از تخفیف نمی‌تواند منفی باشد.")
    .max(MAX_PRICE, "قیمت قبل از تخفیف بیش از حد مجاز است.")
    .nullable()
    .optional()
    .default(null),
  unit: z.enum(PRODUCT_UNITS as [string, ...string[]], { error: "نوع قیمت‌گذاری معتبر نیست." }).default("one-time"),
  delivery: z
    .array(z.enum(DELIVERY_KINDS as [string, ...string[]], { error: "نوع تحویل معتبر نیست." }))
    .min(1, "حداقل یک نوع تحویل را انتخاب کنید.")
    .max(3)
    .refine((items) => new Set(items).size === items.length, "نوع تحویل تکراری است."),
  badge: z
    .object({
      text: localizedRequired(80),
      tone: z.enum(PRODUCT_BADGE_TONES as [string, ...string[]], { error: "رنگ برچسب معتبر نیست." }),
    })
    .nullable()
    .optional()
    .default(null),
  rating: z
    .number({ error: "امتیاز باید عدد باشد." })
    .min(0, "امتیاز بین ۰ تا ۵ است.")
    .max(5, "امتیاز بین ۰ تا ۵ است.")
    .optional()
    .default(0)
    .transform((value) => Math.round(value * 100) / 100),
  sales: z
    .number({ error: "تعداد فروش باید عدد باشد." })
    .int("تعداد فروش باید عدد صحیح باشد.")
    .min(0, "تعداد فروش نمی‌تواند منفی باشد.")
    .max(100_000_000, "تعداد فروش بیش از حد مجاز است.")
    .optional()
    .default(0),
  version: z.string().trim().min(1, "نسخه را وارد کنید.").max(40, "نسخه بیش از حد طولانی است.").default("v1.0.0"),
  icon: z
    .string()
    .refine((value) => ICON_SET.has(value), "آیکون انتخاب‌شده معتبر نیست.")
    .default("Package"),
  tint: z.enum(PRODUCT_TINTS as [string, ...string[]], { error: "رنگ کارت معتبر نیست." }).default("emerald"),
  tags: z.array(localizedOptional(60)).max(20, "حداکثر ۲۰ برچسب مجاز است.").optional().default([]),
  features: z
    .array(localizedRequired(240))
    .min(1, "حداقل یک ویژگی برای محصول بنویسید.")
    .max(20, "حداکثر ۲۰ ویژگی مجاز است."),
  featured: z.boolean().optional().default(false),
  status: z.enum(PRODUCT_STATUSES as [string, ...string[]], { error: "وضعیت محصول معتبر نیست." }).default("draft"),
  sellerId: z.string().trim().max(80).optional(),
};

type CompareAtShape = { price: number; compareAt?: number | null };

function addCompareAtCheck<T extends z.ZodType<CompareAtShape>>(schema: T): T {
  return schema.superRefine((data, ctx) => {
    if (data.compareAt !== null && data.compareAt !== undefined && data.compareAt <= data.price) {
      ctx.addIssue({
        code: "custom",
        path: ["compareAt"],
        message: "قیمت قبل از تخفیف باید بیشتر از قیمت فروش باشد.",
      });
    }
  }) as unknown as T;
}

export const productCreateSchema = addCompareAtCheck(
  z.object({
    id: z
      .string()
      .trim()
      .min(3, "شناسه محصول حداقل ۳ کاراکتر است.")
      .max(80, "شناسه محصول حداکثر ۸۰ کاراکتر است.")
      .regex(PRODUCT_ID_REGEX, "شناسه فقط می‌تواند شامل حروف کوچک انگلیسی، عدد و خط تیره باشد."),
    ...productBaseFields,
  }),
);

export const productUpdateSchema = addCompareAtCheck(
  z.object({
    id: z.string().trim().max(80).optional(),
    ...productBaseFields,
  }),
);

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
