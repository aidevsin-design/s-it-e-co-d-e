import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { TypographyShowcase } from "@/components/typography/TypographyShowcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "فونت‌های سایت",
  description: "نمایش و انتخاب همهٔ خانواده‌های فونت موجود در فروشگاه کدرا.",
};

export default function TypographyPage() {
  return (
    <>
      <SiteHeader />
      <TypographyShowcase />
      <SiteFooter />
    </>
  );
}
