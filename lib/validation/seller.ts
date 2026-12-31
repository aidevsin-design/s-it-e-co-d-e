import { z } from "zod";

const IRAN_MOBILE_INPUT_REGEX = /^(?:\+98|0098|98|0)?9\d{9}$/;

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export const sellerApplicationSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, "نام فروشگاه باید حداقل ۲ کاراکتر باشد.")
    .max(80, "نام فروشگاه بیش از حد طولانی است."),
  description: z
    .string()
    .trim()
    .min(10, "توضیح فروشگاه یا محصولات باید حداقل ۱۰ کاراکتر باشد.")
    .max(1000, "توضیحات بیش از حد طولانی است."),
  website: z
    .string()
    .trim()
    .max(200, "نشانی وب‌سایت بیش از حد طولانی است.")
    .optional()
    .default("")
    .refine((value) => value === "" || isValidHttpUrl(value), {
      message: "نشانی وب‌سایت باید با http یا https شروع شود.",
    }),
  phone: z
    .string()
    .trim()
    .max(30, "شماره تماس معتبر نیست.")
    .optional()
    .default("")
    .transform((value) => value.replace(/[\s-]/g, ""))
    .refine((value) => value === "" || IRAN_MOBILE_INPUT_REGEX.test(value), {
      message: "شماره تماس باید یک شماره موبایل معتبر ایران باشد.",
    }),
});

export type SellerApplicationFormInput = z.input<typeof sellerApplicationSchema>;
export type SellerApplicationParsed = z.output<typeof sellerApplicationSchema>;

export const sellerReviewSchema = z.object({
  action: z.enum(["approve", "reject"], {
    message: "عملیات بررسی باید approve یا reject باشد.",
  }),
  note: z
    .string()
    .trim()
    .max(500, "یادداشت بررسی بیش از حد طولانی است.")
    .optional()
    .default(""),
});

export type SellerReviewInput = z.output<typeof sellerReviewSchema>;
