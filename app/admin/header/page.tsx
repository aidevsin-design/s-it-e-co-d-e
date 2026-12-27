import type { Metadata } from "next";
import { readHeaderConfig } from "@/lib/header-store";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "پنل مدیریت هدر",
  description: "مدیریت تنظیمات هدر فروشگاه کدرا",
};

export default async function AdminHeaderPage() {
  const config = await readHeaderConfig();
  return <AdminApp initialConfig={config} />;
}
