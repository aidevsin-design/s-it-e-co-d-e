import type { Metadata } from "next";
import { AdminOrdersManager } from "@/components/admin/AdminOrdersManager";
import { listOrdersForAdmin } from "@/lib/repositories/orders";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مدیریت سفارش‌ها",
  description: "مشاهده، جستجو و لغو سفارش‌های ثبت‌شده در فروشگاه کدرا",
};

export default async function AdminOrdersPage() {
  const orders = await listOrdersForAdmin({ limit: 200 });

  return <AdminOrdersManager initialOrders={orders} />;
}
