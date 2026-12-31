import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { DocsPage } from "@/components/site/DocsPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مستندات",
  description: "راهنمای فنی مسیرهای API کُدرا، احراز هویت، سفارش‌ها، پرداخت غیرفعال و ابزارهای هوش مصنوعی.",
};

export default function DocsRoute() {
  return (
    <>
      <SiteHeader />
      <DocsPage />
      <SiteFooter />
    </>
  );
}
