import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود و ثبت‌نام",
  description: "ورود یا ساخت حساب کاربری در فروشگاه کدرا",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function safeNext(raw: string): string {
  const value = raw.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value === "/login" || value.startsWith("/login?") || value.startsWith("/api/")) return "/";
  return value.slice(0, 300);
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const next = safeNext(first(sp.next));
  const current = await getCurrentUser();
  if (current) redirect(next);
  const mode = first(sp.mode) === "signup" ? "signup" : "login";

  return (
    <>
      <SiteHeader />
      <LoginForm initialMode={mode} next={next} />
      <SiteFooter />
    </>
  );
}
