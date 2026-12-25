import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/header/SiteHeader";
import { OrdersList } from "@/components/orders/OrdersList";
import { getCurrentUser } from "@/lib/auth/users";
import { listOrdersForUser } from "@/lib/repositories/orders";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سفارش‌های من",
  description: "تاریخچه و وضعیت سفارش‌های شما در فروشگاه کدرا",
};

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/orders");

  const orders = await listOrdersForUser(user.id, { limit: 50 });

  return (
    <>
      <SiteHeader />
      <OrdersList orders={orders} />
      <SiteFooter />
    </>
  );
}
