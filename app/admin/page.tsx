import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getAdminDashboardStats } from "@/lib/repositories/admin-dashboard";

export const metadata: Metadata = {
  title: "داشبورد مدیریت",
  description: "نمای کلی مدیریت فروشگاه کُدرا",
};

export default async function AdminPage() {
  const stats = await getAdminDashboardStats();
  return <AdminDashboard stats={stats} />;
}
