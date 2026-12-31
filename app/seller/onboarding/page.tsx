import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SellerOnboardingPage } from "@/components/site/SellerOnboardingPage";
import { getCurrentUser } from "@/lib/auth/users";
import { isApprovedSeller, listApplicationsForUser } from "@/lib/repositories/sellers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "درخواست فروشندگی",
  description: "ثبت درخواست فروشندگی در کُدرا و مشاهده وضعیت بررسی آن.",
};

export default async function SellerOnboardingRoute() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/seller/onboarding");

  const [applications, seller] = await Promise.all([
    listApplicationsForUser(user.id),
    isApprovedSeller(user.id),
  ]);

  return (
    <>
      <SiteHeader />
      <SellerOnboardingPage
        user={{ name: user.name, email: user.email, phone: user.phone, roles: user.roles }}
        initialApplications={applications}
        initialSeller={seller}
      />
      <SiteFooter />
    </>
  );
}
