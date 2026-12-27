import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/header/SiteHeader";
import { OrderDetail } from "@/components/orders/OrderDetail";
import { getCurrentUser } from "@/lib/auth/users";
import { getOrderDeliverablesForActor } from "@/lib/deliverables/service";
import { buildOrderPaymentPanelView } from "@/lib/payments/panel";
import { getPaymentAvailability } from "@/lib/payments/provider";
import { getOrderPaymentView } from "@/lib/payments/service";
import { getOrderByIdForUser } from "@/lib/repositories/orders";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "جزئیات سفارش",
  description: "مشاهده اقلام، مبالغ و وضعیت پرداخت سفارش در فروشگاه کدرا",
};

function decodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params;
  const decoded = decodeSegment(id);

  const user = await getCurrentUser();
  if (!user) {
    const nextPath = decoded ? `/orders/${encodeURIComponent(decoded)}` : "/orders";
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (!decoded) notFound();

  const order = await getOrderByIdForUser(decoded, user.id);
  if (!order) notFound();

  const deliveries = await getOrderDeliverablesForActor(order.id, { userId: user.id, admin: false });
  const paymentView = await getOrderPaymentView(order.id, { userId: user.id, admin: false });
  const paymentPanel = buildOrderPaymentPanelView({
    orderStatus: order.status,
    payment: paymentView?.payment ?? getPaymentAvailability(),
    intent: paymentView?.intent ?? null,
  });

  return (
    <>
      <SiteHeader />
      <OrderDetail
        order={order}
        deliverables={deliveries?.deliverables ?? []}
        paymentPanel={paymentPanel}
      />
      <SiteFooter />
    </>
  );
}
