import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/header/SiteHeader";
import { OrderInvoiceView } from "@/components/orders/OrderInvoiceView";
import { getCurrentUser, isAdmin } from "@/lib/auth/users";
import { getOrderInvoiceForActor } from "@/lib/orders/invoice";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "صورتحساب سفارش",
  description: "مشاهده و چاپ پیش‌فاکتور یا رسید پرداخت سفارش در فروشگاه کدرا",
  robots: { index: false, follow: false },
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

export default async function OrderInvoicePage({ params }: Props) {
  const { id } = await params;
  const decoded = decodeSegment(id);

  const user = await getCurrentUser();
  if (!user) {
    const nextPath = decoded ? `/orders/${encodeURIComponent(decoded)}/invoice` : "/orders";
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (!decoded) notFound();

  const invoice = await getOrderInvoiceForActor(decoded, { userId: user.id, admin: isAdmin(user) });
  if (!invoice) notFound();

  return (
    <>
      <SiteHeader />
      <OrderInvoiceView invoice={invoice} />
      <SiteFooter />
    </>
  );
}
