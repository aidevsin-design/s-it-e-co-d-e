import type { Metadata } from "next";
import { AdminSellersManager } from "@/components/admin/AdminSellersManager";
import { listApplicationsForAdmin } from "@/lib/repositories/sellers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مدیریت درخواست‌های فروشندگی",
  description: "بررسی و تأیید یا رد درخواست‌های فروشندگی در پنل مدیریت کُدرا",
};

export default async function AdminSellersPage() {
  const applications = await listApplicationsForAdmin("all");
  return <AdminSellersManager initialApplications={applications} />;
}
