import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { AiChatPage } from "@/components/ai/AiChatPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "دستیار هوش مصنوعی",
  description: "گفتگو با مدل‌های هوش مصنوعی رایگان کُدرا؛ پاسخ‌های زنده با مدل‌های در دسترس و جایگزینی خودکار.",
};

export default async function AiRoute({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawPrompt = Array.isArray(params.prompt) ? params.prompt[0] : params.prompt;
  const initialPrompt = typeof rawPrompt === "string" ? rawPrompt.slice(0, 4000) : "";

  return (
    <>
      <SiteHeader />
      <AiChatPage initialPrompt={initialPrompt} />
      <SiteFooter />
    </>
  );
}
