import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { ToolsPage } from "@/components/tools/ToolsPage";

export const metadata: Metadata = {
  title: "ابزارها",
  description: "ابزارهای هوشمند و کاربردی کُدرا برای تولید محتوا، تحلیل و اتوماسیون.",
};

export default function ToolsRoute() {
  return (
    <>
      <SiteHeader />
      <ToolsPage />
      <SiteFooter />
    </>
  );
}
