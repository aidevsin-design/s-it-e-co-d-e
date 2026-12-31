import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SupportPage } from "@/components/site/SupportPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پشتیبانی",
  description: "راه‌های تماس با پشتیبانی کُدرا، ساعات پاسخ‌گویی و راهنماهای سریع.",
};

export default function SupportRoute() {
  return (
    <>
      <SiteHeader />
      <SupportPage />
      <SiteFooter />
    </>
  );
}
