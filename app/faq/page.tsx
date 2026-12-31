import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { FaqPage } from "@/components/site/FaqPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پرسش‌های متداول",
  description: "پاسخ پرسش‌های رایج درباره خرید، پرداخت، تحویل، فروشندگی و ابزارهای کُدرا.",
};

export default function FaqRoute() {
  return (
    <>
      <SiteHeader />
      <FaqPage />
      <SiteFooter />
    </>
  );
}
