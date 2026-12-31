import { z } from "zod";

export const orderItemInputSchema = z.object({
  productId: z.string().trim().min(1, "شناسه محصول الزامی است.").max(120),
  quantity: z.coerce.number().int("تعداد باید عدد صحیح باشد.").min(1, "حداقل تعداد ۱ است.").max(20, "حداکثر تعداد هر آیتم ۲۰ است."),
});

export const orderCreateSchema = z.object({
  items: z.array(orderItemInputSchema).min(1, "سبد خرید خالی است.").max(50, "حداکثر ۵۰ آیتم در هر سفارش مجاز است."),
  notes: z.string().trim().max(500, "یادداشت سفارش حداکثر ۵۰۰ کاراکتر است.").optional(),
  /** کلید idempotency برای جلوگیری از ثبت سفارش تکراری در تلاش مجدد/قطعی شبکه. */
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "کلید یکتای سفارش معتبر نیست.")
    .max(80, "کلید یکتای سفارش بیش از حد طولانی است.")
    .regex(/^[A-Za-z0-9._:-]+$/, "کلید یکتای سفارش شامل کاراکتر نامعتبر است.")
    .optional(),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;

/** در این مرحله مدیر فقط می‌تواند سفارش در انتظار پرداخت را لغو کند. */
export const orderCancelSchema = z.object({
  status: z.literal("cancelled"),
});

/** پیگیری عمومی سفارش: شماره سفارش + ایمیل یا موبایل ثبت‌شده روی همان سفارش. */
export const orderTrackSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(3, "شماره سفارش را وارد کنید.")
    .max(40, "شماره سفارش بیش از حد طولانی است."),
  contact: z
    .string()
    .trim()
    .min(5, "ایمیل یا شماره موبایل ثبت‌شده روی سفارش را وارد کنید.")
    .max(254, "ایمیل یا شماره موبایل بیش از حد طولانی است."),
});

export type OrderTrackInput = z.infer<typeof orderTrackSchema>;

export type OrderCancelInput = z.infer<typeof orderCancelSchema>;
