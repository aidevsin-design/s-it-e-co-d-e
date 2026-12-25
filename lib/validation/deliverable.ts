import { z } from "zod";

/** عملیات مدیریت تحویل: افزودن محتوا (attach) یا لغو (revoke). */
export const deliverablePatchSchema = z
  .object({
    action: z.enum(["attach", "revoke"], { message: "عملیات نامعتبر است." }),
    filePath: z.string().trim().max(500, "مسیر فایل حداکثر ۵۰۰ کاراکتر است.").optional(),
    licenseKey: z.string().trim().max(200, "کلید لایسنس حداکثر ۲۰۰ کاراکتر است.").optional(),
    serviceNote: z.string().trim().max(1000, "توضیح سرویس حداکثر ۱۰۰۰ کاراکتر است.").optional(),
  })
  .refine((data) => data.action !== "attach" || Boolean(data.filePath || data.licenseKey || data.serviceNote), {
    message: "برای افزودن محتوا باید حداقل یکی از فایل، کلید لایسنس یا توضیح سرویس ارسال شود.",
    path: ["action"],
  });

export type DeliverablePatchInput = z.infer<typeof deliverablePatchSchema>;
