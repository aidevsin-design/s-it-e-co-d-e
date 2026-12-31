import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SellersPage } from "@/components/site/SellersPage";
import { listApprovedSellers } from "@/lib/repositories/sellers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "فروشندگان",
  description: "فهرست فروشندگان تأییدشدهٔ محصولات دیجیتال در کُدرا و راهنمای شروع فروش.",
};

export default async function SellersRoute() {
  let sellers: Awaited<ReturnType<typeof listApprovedSellers>> = [];
  try {
    sellers = await listApprovedSellers();
  } catch (error) {
    console.error("[sellers] failed to load seller directory", error);
  }

  return (
    <>
      <SiteHeader />
      <SellersPage sellers={sellers} />
      <SiteFooter />
    </>
  );
}
