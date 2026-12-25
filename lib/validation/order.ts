import { z } from "zod";

export const orderItemInputSchema = z.object({
  productId: z.string().trim().min(1, "شناسه محصول الزامی است.").max(120),
  quantity: z.coerce.number().int("تعداد باید عدد صحیح باشد.").min(1, "حداقل تعداد ۱ است.").max(20, "حداکثر تعداد هر آیتم ۲۰ است."),
});

export const orderCreateSchema = z.object({
  items: z.array(orderItemInputSchema).min(1, "سبد خرید خالی است.").max(50, "حداکثر ۵۰ آیتم در هر سفارش مجاز است."),
  notes: z.string().trim().max(500, "یادداشت سفارش حداکثر ۵۰۰ کاراکتر است.").optional(),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
