import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { OrderTrackingPage } from "@/components/site/OrderTrackingPage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پیگیری سفارش",
  description: "وضعیت سفارش کدرا را با شماره سفارش و ایمیل یا شماره موبایل ثبت‌شده پیگیری کنید.",
};

export default function OrderTrackingRoute() {
  return (
    <>
      <SiteHeader />
      <OrderTrackingPage />
      <SiteFooter />
    </>
  );
}
