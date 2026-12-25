import { z } from "zod";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/password";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const IRAN_MOBILE_INPUT_REGEX = /^(?:\+98|0098|98|0)?9\d{9}$/;

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "ایمیل یا شماره موبایل را وارد کنید.")
    .max(254, "ایمیل یا شماره موبایل بیش از حد طولانی است."),
  password: z
    .string()
    .min(1, "رمز عبور را وارد کنید.")
    .max(PASSWORD_MAX_LENGTH, "رمز عبور بیش از حد طولانی است."),
  remember: z.boolean().optional().default(false),
});

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "نام و نام خانوادگی باید حداقل ۳ کاراکتر باشد.")
    .max(80, "نام و نام خانوادگی بیش از حد طولانی است."),
  mobile: z
    .string()
    .trim()
    .max(30, "شماره موبایل معتبر نیست.")
    .transform((value) => value.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(IRAN_MOBILE_INPUT_REGEX, "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.")),
  email: z
    .string()
    .trim()
    .max(254, "ایمیل بیش از حد طولانی است.")
    .regex(EMAIL_REGEX, "یک ایمیل معتبر وارد کنید."),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, "رمز عبور باید حداقل ۸ کاراکتر باشد.")
    .max(PASSWORD_MAX_LENGTH, "رمز عبور بیش از حد طولانی است."),
  terms: z.literal(true, { error: "برای ادامه باید قوانین را بپذیرید." }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

export function firstZodMessage(error: z.ZodError, fallback = "داده‌های ارسالی معتبر نیستند."): string {
  return error.issues[0]?.message || fallback;
}
