/** آدرس بازگشت درگاه فقط http/https بدون اطلاعات ورود؛ جلوی javascript:/data: و open-redirect ناامن را می‌گیرد. */
export function isSafePaymentRedirectUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2_000) return false;
  try {
    const url = new URL(trimmed);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}
